'use client'

import React, { useEffect, useRef, useState } from 'react'
import { ReviewDeleteDialog } from '@/components/pages/protected/reviews/common/review-delete-dialog'
import { useSession } from 'next-auth/react'
import { useQueryClient } from '@tanstack/react-query'
import { SheetHeader } from '@theopenlane/ui/sheet'
import { Form } from '@theopenlane/ui/form'
import { Badge } from '@theopenlane/ui/badge'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { ReviewReviewStatus, type CreateReviewInput, type EntityQuery, type UpdateEntityInput, type UpdateReviewInput } from '@repo/codegen/src/schema'
import { useCreateReview, useUpdateReview, type ReviewDetailNode } from '@/lib/graphql-hooks/review'
import { useUpdateEntity } from '@/lib/graphql-hooks/entity'
import { useObjectPermissionRoles } from '@/components/shared/crud-base/use-object-permission'
import { SlideoutHeader } from '@/components/shared/crud-base/slideout-header'
import { buildReviewViewMenuActions } from '@/components/pages/protected/reviews/common/review-menu-actions'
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
import ReviewApprovalFormActions from '@/components/pages/protected/reviews/common/review-approval-form-actions'
import {
  buildCreatedReviewState,
  buildReviewActionCreateInput,
  buildReviewActionUpdateInput,
  reviewActionNotification,
  type TReviewApprovalAction,
  type TStoredReviewState,
} from '@/components/pages/protected/reviews/common/review-approval-actions'
import { buildVendorReviewDefaults, VENDOR_REVIEW_UPDATE_FIELDS, VENDOR_RISK_UPDATE_FIELDS } from './vendor-review-utils'
import { reviewedByDisplayName, sessionReviewedByInput } from '@/components/pages/protected/reviews/review-responsibility'
import { REVIEW_CLASSIFICATION_ENUM, REVIEW_KIND_ENUM, useWritableEnumName } from '@/lib/graphql-hooks/custom-type-enum'
import { REVIEW_KIND_NAMES } from '@/components/pages/protected/reviews/common/review-kinds'

type TVendorReviewSheetBodyProps = {
  vendor: EntityQuery['entity']
  review?: ReviewDetailNode
  canEditVendor: boolean
  onClose: () => void
  onDone?: () => void
  onUnsavedChangesChange?: (hasUnsavedChanges: boolean) => void
  onSeeAllFields?: () => void
}

const VendorReviewSheetBody: React.FC<TVendorReviewSheetBodyProps> = ({ vendor, review, canEditVendor, onClose, onDone = onClose, onUnsavedChangesChange, onSeeAllFields }) => {
  const isCreate = !review
  const { data: session } = useSession()
  const queryClient = useQueryClient()
  const { successNotification, errorNotification } = useNotification()
  const plateEditorHelper = usePlateEditor()

  const [isEditing, setIsEditing] = useState(isCreate)
  const [pendingAction, setPendingAction] = useState<TReviewApprovalAction | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [createdReview, setCreatedReview] = useState<TStoredReviewState | null>(null)

  const stagedFilesRef = useRef<File[]>([])
  const [hasStagedFiles, setHasStagedFiles] = useState(false)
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

  const hasUnsavedChanges = isEditing && (form.formState.isDirty || hasStagedFiles)

  useEffect(() => {
    onUnsavedChangesChange?.(hasUnsavedChanges)
  }, [hasUnsavedChanges, onUnsavedChangesChange])

  const { mutateAsync: createReview } = useCreateReview()
  const writableReviewClassification = useWritableEnumName(REVIEW_CLASSIFICATION_ENUM)
  const writableReviewKind = useWritableEnumName(REVIEW_KIND_ENUM)
  const { mutateAsync: updateReview } = useUpdateReview()
  const { mutateAsync: updateEntity } = useUpdateEntity()

  const startEditing = () => {
    form.reset(buildVendorReviewDefaults(vendor, review))
    setIsEditing(true)
  }

  const submit = async (formData: VendorReviewFormData, action: TReviewApprovalAction) => {
    if (isSubmittingRef.current) {
      return
    }

    isSubmittingRef.current = true
    setPendingAction(action)

    const now = new Date().toISOString()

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

        const reviewInput: UpdateReviewInput = { ...changedInput, ...buildReviewActionUpdateInput(action, storedReview, now) }
        const input: UpdateReviewInput = Object.keys(reviewInput).length > 0 ? { ...reviewInput, ...contextBackfill } : reviewInput

        if (Object.keys(input).length > 0) {
          await updateReview({ updateReviewId: existingReviewId, input })
          didUpdate = true
        }
      } else {
        const details = await plateToHtmlOrNull(formData.description, plateEditorHelper)
        const input: CreateReviewInput = {
          title: formData.title,
          ...buildReviewActionCreateInput(action, now),
          entityIDs: [vendor.id],
          reportedAt: now,
          ...sessionReviewedByInput(session),
          reviewKindName: writableReviewKind(REVIEW_KIND_NAMES.vendor),
          ...(details ? { details } : {}),
          reviewClassificationName: writableReviewClassification(formData.tier),
          ...(vendor.environmentName ? { environmentName: vendor.environmentName } : {}),
          ...(vendor.scopeName ? { scopeName: vendor.scopeName } : {}),
          ...(existingFileIdsRef.current.length > 0 ? { fileIDs: existingFileIdsRef.current } : {}),
        }

        const result = await createReview({ input, reviewFiles: stagedFilesRef.current.length > 0 ? stagedFilesRef.current : undefined })
        stagedFilesRef.current = []
        existingFileIdsRef.current = []
        setCreatedReview(buildCreatedReviewState(result.createReview.review.id, action, now))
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

      successNotification(reviewActionNotification(action, didCreate))

      if (isCreate) {
        onDone()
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
          menuActions={showViewActions ? buildReviewViewMenuActions({ onSeeAllFields, onDelete: deleteAllowed ? () => setIsDeleteDialogOpen(true) : undefined }) : []}
          formActions={
            isEditing ? (
              <ReviewApprovalFormActions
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
              setHasStagedFiles(files.length > 0)
            }}
            onExistingFileIdsChange={(fileIds) => {
              existingFileIdsRef.current = fileIds
            }}
          />
        </form>
      </Form>

      <ReviewDeleteDialog review={review} open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen} onDeleted={onDone} />
    </>
  )
}

export default VendorReviewSheetBody
