'use client'

import React, { useRef, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useQueryClient } from '@tanstack/react-query'
import { SheetHeader } from '@repo/ui/sheet'
import { Form } from '@repo/ui/form'
import { Badge } from '@repo/ui/badge'
import { ConfirmationDialog } from '@repo/ui/confirmation-dialog'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { ReviewReviewStatus, type CreateReviewInput, type EntityQuery, type UpdateEntityInput, type UpdateReviewInput } from '@repo/codegen/src/schema'
import { useBulkDeleteReview, useCreateReview, useUpdateReview, type ReviewsNodeNonNull } from '@/lib/graphql-hooks/review'
import { useUpdateEntity } from '@/lib/graphql-hooks/entity'
import { useObjectPermissionRoles } from '@/components/shared/crud-base/use-object-permission'
import { deleteMenuAction, SlideoutHeader } from '@/components/shared/crud-base/slideout-header'
import { canDelete, canEdit } from '@/lib/authz/utils'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { DateCell } from '@/components/shared/crud-base/columns/date-cell'
import { plateToHtmlOrNull } from '@/components/shared/plate/plate-utils'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import useVendorReviewFormSchema, { type VendorReviewFormData } from './use-vendor-review-form-schema'
import { useDirtyInput } from '@/hooks/useDirtyInput'
import { withRiskRating } from '@/lib/vendor-risk-rating'
import { useVendorRiskThresholds } from '@/lib/graphql-hooks/vendor-scoring-config'
import VendorReviewContextPanel from './vendor-review-context-panel'
import VendorReviewFieldsPanel from './vendor-review-fields-panel'
import VendorReviewFormActions, { type TVendorReviewAction } from './vendor-review-form-actions'
import { buildVendorReviewDefaults, VENDOR_REVIEW_UPDATE_FIELDS, VENDOR_RISK_UPDATE_FIELDS } from './vendor-review-utils'
import { reviewedByDisplayName, sessionReviewedByInput } from '@/components/pages/protected/reviews/review-responsibility'
import { useWritableReviewEnumName } from '@/components/pages/protected/reviews/hooks/use-review-enum-options'
import { REVIEW_CLASSIFICATION_ENUM } from '@/lib/graphql-hooks/custom-type-enum'

const STATUS_BY_ACTION: Partial<Record<TVendorReviewAction, ReviewReviewStatus>> = {
  draft: ReviewReviewStatus.IN_PROGRESS,
  complete: ReviewReviewStatus.COMPLETED,
  completeAndApprove: ReviewReviewStatus.COMPLETED,
}

type TVendorReviewSheetBodyProps = {
  vendor: EntityQuery['entity']
  review?: ReviewsNodeNonNull
  canEditVendor: boolean
  onClose: () => void
}

type TStoredReviewState = Pick<ReviewsNodeNonNull, 'id' | 'status' | 'approved' | 'approvedAt' | 'reviewedAt'>

const VendorReviewSheetBody: React.FC<TVendorReviewSheetBodyProps> = ({ vendor, review, canEditVendor, onClose }) => {
  const isCreate = !review
  const { data: session } = useSession()
  const queryClient = useQueryClient()
  const { successNotification, errorNotification } = useNotification()
  const plateEditorHelper = usePlateEditor()

  const [isEditing, setIsEditing] = useState(isCreate)
  const [pendingAction, setPendingAction] = useState<TVendorReviewAction | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [createdReview, setCreatedReview] = useState<TStoredReviewState | null>(null)

  const stagedFilesRef = useRef<File[]>([])
  const existingFileIdsRef = useRef<string[]>([])
  const isSubmittingRef = useRef(false)

  const [initialValues] = useState(() => buildVendorReviewDefaults(vendor, review))
  const { form } = useVendorReviewFormSchema(initialValues)
  const buildDirtyInput = useDirtyInput(form)
  const riskThresholds = useVendorRiskThresholds()
  const savedDescription = review?.details ?? ''
  const reviewId = review?.id ?? createdReview?.id

  const permissionRoles = useObjectPermissionRoles(ObjectTypes.REVIEW, review?.id)
  const editAllowed = canEdit(permissionRoles, session)
  const deleteAllowed = canDelete(permissionRoles)

  const { mutateAsync: createReview } = useCreateReview()
  const writableReviewClassification = useWritableReviewEnumName(REVIEW_CLASSIFICATION_ENUM)
  const { mutateAsync: updateReview } = useUpdateReview()
  const { mutateAsync: deleteReviews, isPending: isDeleting } = useBulkDeleteReview()
  const { mutateAsync: updateEntity } = useUpdateEntity()

  const startEditing = () => {
    form.reset(buildVendorReviewDefaults(vendor, review))
    setIsEditing(true)
  }

  const submit = async (formData: VendorReviewFormData, action: TVendorReviewAction) => {
    if (isSubmittingRef.current) {
      return
    }

    isSubmittingRef.current = true
    setPendingAction(action)

    const now = new Date().toISOString()
    const nextStatus = STATUS_BY_ACTION[action]
    const approves = action === 'approve' || action === 'completeAndApprove'
    const completes = nextStatus === ReviewReviewStatus.COMPLETED

    try {
      const storedReview: TStoredReviewState | null = review ?? createdReview
      const existingReviewId = storedReview?.id
      let didCreate = false
      let didUpdate = false

      if (existingReviewId) {
        const contextBackfill: UpdateReviewInput = {
          ...(review?.environmentName || !vendor.environmentName ? {} : { environmentName: vendor.environmentName }),
          ...(review?.scopeName || !vendor.scopeName ? {} : { scopeName: vendor.scopeName }),
        }
        const changedInput = await buildDirtyInput<UpdateReviewInput>(formData, VENDOR_REVIEW_UPDATE_FIELDS)

        const reviewInput: UpdateReviewInput = {
          ...changedInput,
          ...(nextStatus && nextStatus !== storedReview?.status ? { status: nextStatus } : {}),
          ...(approves && !storedReview?.approved ? { approved: true, approvedAt: now } : {}),
          ...(action === 'draft' && storedReview?.approved ? { approved: false } : {}),
          ...(action === 'draft' && storedReview?.approvedAt ? { clearApprovedAt: true } : {}),
          ...(action === 'draft' && storedReview?.reviewedAt ? { clearReviewedAt: true } : {}),
          ...(completes && !storedReview?.reviewedAt ? { reviewedAt: now } : {}),
        }
        const input: UpdateReviewInput = Object.keys(reviewInput).length > 0 ? { ...reviewInput, ...contextBackfill } : reviewInput

        if (Object.keys(input).length > 0) {
          await updateReview({ updateReviewId: existingReviewId, input })
          didUpdate = true
        }
      } else {
        const details = await plateToHtmlOrNull(formData.description, plateEditorHelper)
        const input: CreateReviewInput = {
          title: formData.title,
          status: nextStatus ?? ReviewReviewStatus.IN_PROGRESS,
          approved: approves,
          entityIDs: [vendor.id],
          reportedAt: now,
          ...sessionReviewedByInput(session),
          ...(approves ? { approvedAt: now } : {}),
          ...(completes ? { reviewedAt: now } : {}),
          ...(details ? { details } : {}),
          reviewClassificationName: writableReviewClassification(formData.tier),
          ...(vendor.environmentName ? { environmentName: vendor.environmentName } : {}),
          ...(vendor.scopeName ? { scopeName: vendor.scopeName } : {}),
          ...(existingFileIdsRef.current.length > 0 ? { fileIDs: existingFileIdsRef.current } : {}),
        }

        const result = await createReview({ input, reviewFiles: stagedFilesRef.current.length > 0 ? stagedFilesRef.current : undefined })
        stagedFilesRef.current = []
        existingFileIdsRef.current = []
        setCreatedReview({
          id: result.createReview.review.id,
          status: nextStatus ?? ReviewReviewStatus.IN_PROGRESS,
          approved: approves,
          approvedAt: approves ? now : null,
          reviewedAt: completes ? now : null,
        })
        didCreate = true

        queryClient.invalidateQueries({ queryKey: ['entities'] })
      }

      const riskInput = canEditVendor ? withRiskRating(await buildDirtyInput<UpdateEntityInput>(formData, VENDOR_RISK_UPDATE_FIELDS), riskThresholds) : {}
      if (Object.keys(riskInput).length > 0) {
        await updateEntity({ updateEntityId: vendor.id, input: riskInput })
        didUpdate = true
      }

      if (!didCreate && !didUpdate) {
        form.reset()
        setIsEditing(false)
        return
      }

      successNotification({
        title: action === 'draft' ? 'Draft saved' : didCreate ? 'Review created' : 'Review updated',
        description: approves ? 'The review has been saved and approved.' : nextStatus ? `The review has been saved as ${getEnumLabel(nextStatus)}.` : 'Your changes have been saved.',
      })

      if (isCreate) {
        onClose()
      } else {
        setIsEditing(false)
      }
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    } finally {
      isSubmittingRef.current = false
      setPendingAction(null)
    }
  }

  const handleDelete = async () => {
    if (!review) {
      return
    }

    try {
      const result = await deleteReviews({ ids: [review.id] })
      const { notDeletedIDs, error } = result.deleteBulkReview
      if (error || (notDeletedIDs?.length ?? 0) > 0) {
        throw new Error(error || 'The review could not be deleted.')
      }

      successNotification({ title: 'Review deleted' })
      setIsDeleteDialogOpen(false)
      onClose()
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    }
  }

  const headerTitle = isCreate ? 'Create Review' : isEditing ? 'Edit Review' : review.title
  const showViewActions = !isCreate && !isEditing
  const isCompleted = review?.status === ReviewReviewStatus.COMPLETED

  const reviewedBy = review ? reviewedByDisplayName(review) : undefined

  const reviewMeta = review ? (
    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
      {review.status ? <Badge variant="select">{getEnumLabel(review.status)}</Badge> : null}
      {review.approved ? <Badge variant="green">Approved</Badge> : null}
      {reviewedBy ? <span>Reviewed by {reviewedBy}</span> : null}
      {review.reportedAt ? (
        <span className="flex items-center gap-1">
          Reported on <DateCell value={review.reportedAt} />
        </span>
      ) : null}
    </div>
  ) : undefined

  return (
    <>
      <SheetHeader className="sticky top-0 z-10 bg-secondary pb-4">
        <SlideoutHeader
          title={headerTitle}
          belowTitle={reviewMeta}
          onClose={onClose}
          onEdit={showViewActions && editAllowed ? startEditing : undefined}
          menuActions={showViewActions && deleteAllowed ? [deleteMenuAction(() => setIsDeleteDialogOpen(true))] : []}
          formActions={
            isEditing ? (
              <VendorReviewFormActions
                pendingAction={pendingAction}
                isCreate={isCreate}
                isCompleted={isCompleted}
                isApproved={!!review?.approved}
                onCancel={isCreate ? undefined : () => setIsEditing(false)}
                onSubmit={(action) => form.handleSubmit((formData) => submit(formData, action))()}
              />
            ) : undefined
          }
        />
      </SheetHeader>

      <Form {...form}>
        <form className="flex flex-col gap-4 pr-2 pb-4" onSubmit={(e) => e.preventDefault()}>
          <VendorReviewContextPanel vendor={vendor} form={form} isEditing={isEditing && canEditVendor} />
          <VendorReviewFieldsPanel
            form={form}
            isEditing={isEditing}
            reviewId={reviewId}
            savedDescription={savedDescription}
            summary={review?.summary}
            onStagedFilesChange={(files) => {
              stagedFilesRef.current = files
            }}
            onExistingFileIdsChange={(fileIds) => {
              existingFileIdsRef.current = fileIds
            }}
          />
        </form>
      </Form>

      {review && (
        <ConfirmationDialog
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
          onConfirm={handleDelete}
          confirmationText="Delete"
          loading={isDeleting}
          title="Delete Review"
          description={
            <>
              This action cannot be undone. This will permanently remove <b>{review.title}</b>.
            </>
          }
        />
      )}
    </>
  )
}

export default VendorReviewSheetBody
