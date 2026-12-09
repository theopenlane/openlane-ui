'use client'

import React, { useEffect, useRef, useState } from 'react'
import { ReviewDeleteDialog } from '@/components/pages/protected/reviews/common/review-delete-dialog'
import { useSession } from 'next-auth/react'
import { SheetHeader } from '@repo/ui/sheet'
import { Form } from '@repo/ui/form'
import { Panel } from '@repo/ui/panel'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { ReviewReviewStatus } from '@repo/codegen/src/schema'
import { useReviewComments, type ReviewDetailNode } from '@/lib/graphql-hooks/review'
import { REVIEW_CLASSIFICATION_ENUM, REVIEW_KIND_ENUM } from '@/lib/graphql-hooks/custom-type-enum'
import { useObjectPermissionRoles } from '@/components/shared/crud-base/use-object-permission'
import { deleteMenuAction, SlideoutHeader } from '@/components/shared/crud-base/slideout-header'
import { CustomEnumChipCell } from '@/components/shared/crud-base/columns/custom-enum-chip-cell'
import CommentsSection from '@/components/shared/comments/comments-section'
import { canDelete, canEdit } from '@/lib/authz/utils'
import { seeAllFieldsMenuAction } from '@/components/pages/protected/reviews/common/see-all-fields-menu-actions'
import ReviewApprovalFormActions from '@/components/pages/protected/reviews/common/review-approval-form-actions'
import { ReviewApprovalBanner } from '@/components/pages/protected/reviews/common/review-approval-banner'
import { ReviewDocumentsSection } from '@/components/pages/protected/reviews/create/form/fields/documents-section'
import { RiskReviewContextEditor, RiskReviewContextSummary } from './risk-review-context-panel'
import { RiskReviewDetailsEditor, RiskReviewDetailsSummary } from './risk-review-details-panel'
import { RiskReviewControlsPanel } from './risk-review-controls-panel'
import { RiskReviewFollowUpsPanel, type TFollowUpDraft } from './risk-review-follow-ups-panel'
import { RiskReviewHeaderMeta } from './risk-review-header-meta'
import { RiskReviewResponsibility } from './risk-review-responsibility'
import { useRiskReviewActions } from './use-risk-review-actions'
import { useRiskReviewControls, useRiskReviewFollowUps } from './use-risk-review-related'
import { buildRiskReviewDefaults, type TRiskReviewRisk } from './risk-review-utils'
import useRiskReviewFormSchema from './use-risk-review-form-schema'

type TRiskReviewSheetBodyProps = {
  risk: TRiskReviewRisk
  review?: ReviewDetailNode
  canEditRisk: boolean
  onClose: () => void
  onDone?: () => void
  onUnsavedChangesChange?: (hasUnsavedChanges: boolean) => void
  onSeeAllFields?: () => void
}

const RiskReviewSheetBody: React.FC<TRiskReviewSheetBodyProps> = ({ risk, review, canEditRisk, onClose, onDone = onClose, onUnsavedChangesChange, onSeeAllFields }) => {
  const isCreate = !review
  const { data: session } = useSession()

  const [isEditing, setIsEditing] = useState(isCreate)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [stagedFollowUps, setStagedFollowUps] = useState<TFollowUpDraft[]>([])
  const stagedFilesRef = useRef<File[]>([])
  const [hasStagedFiles, setHasStagedFiles] = useState(false)
  const existingFileIdsRef = useRef<string[]>([])

  const [initialValues] = useState(() => buildRiskReviewDefaults(risk, review))
  const { form } = useRiskReviewFormSchema(initialValues)

  const permissionRoles = useObjectPermissionRoles(ObjectTypes.REVIEW, review?.id)
  const editAllowed = canEdit(permissionRoles, session)
  const deleteAllowed = canDelete(permissionRoles)

  const controls = useRiskReviewControls(risk, review)
  const followUps = useRiskReviewFollowUps(review, stagedFollowUps)
  const comments = useReviewComments(review?.id)

  const actions = useRiskReviewActions({
    risk,
    review,
    form,
    canEditRisk,
    linkedControlIds: { controlIDs: controls.controlIDs, subcontrolIDs: controls.subcontrolIDs },
    stagedFollowUps,
    stagedFilesRef,
    existingFileIdsRef,
    onSaved: () => (isCreate ? onDone() : setIsEditing(false)),
  })

  const hasUnsavedChanges = isEditing && (form.formState.isDirty || stagedFollowUps.length > 0 || hasStagedFiles)

  useEffect(() => {
    onUnsavedChangesChange?.(hasUnsavedChanges)
  }, [hasUnsavedChanges, onUnsavedChangesChange])

  const startEditing = () => {
    form.reset(buildRiskReviewDefaults(risk, review))
    setIsEditing(true)
  }

  const stageFollowUp = async (draft: TFollowUpDraft) => {
    setStagedFollowUps((current) => [...current, draft])
    return true
  }

  const showViewActions = !isCreate && !isEditing
  const viewMenuActions = [...(onSeeAllFields ? [seeAllFieldsMenuAction(onSeeAllFields)] : []), ...(deleteAllowed ? [deleteMenuAction(() => setIsDeleteDialogOpen(true))] : [])]
  const headerTitle = isCreate ? 'Create Review' : isEditing ? 'Edit Review' : review.title
  const isCompleted = review?.status === ReviewReviewStatus.COMPLETED
  const isAwaitingApproval = showViewActions && isCompleted && !review.approved && editAllowed

  return (
    <>
      <SheetHeader className="sticky top-0 z-10 bg-secondary pb-4">
        <SlideoutHeader
          title={headerTitle}
          belowTitle={showViewActions ? <RiskReviewHeaderMeta review={review} canEdit={editAllowed} onStatusChange={actions.changeStatus} /> : undefined}
          onClose={onClose}
          onEdit={showViewActions && editAllowed ? startEditing : undefined}
          menuActions={showViewActions ? viewMenuActions : []}
          formActions={
            isEditing ? (
              <ReviewApprovalFormActions
                pendingAction={actions.pendingAction}
                isCreate={isCreate}
                isCompleted={isCompleted}
                isApproved={!!review?.approved}
                onCancel={isCreate ? undefined : () => setIsEditing(false)}
                isDisabled={isCreate && (controls.isLoading || controls.isError)}
                onSubmit={(action) => form.handleSubmit((formData) => actions.submit(formData, action))()}
              />
            ) : undefined
          }
        />
      </SheetHeader>

      <Form {...form}>
        <form
          className="flex flex-col gap-4 pr-2 pb-4"
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
          }}
        >
          {isAwaitingApproval && <ReviewApprovalBanner onApprove={actions.approve} onRequestChanges={actions.requestChanges} />}

          {isEditing || !review ? (
            <>
              <RiskReviewContextEditor risk={risk} form={form} canEditRisk={canEditRisk} />
              <RiskReviewDetailsEditor form={form} savedDetails={review?.details ?? ''} />
            </>
          ) : (
            <>
              <RiskReviewContextSummary risk={risk} />
              <RiskReviewDetailsSummary
                responsibility={<RiskReviewResponsibility review={review} isEditAllowed={editAllowed} onUpdate={actions.updateReviewFields} />}
                classification={review.reviewClassificationName ? <CustomEnumChipCell value={review.reviewClassificationName} {...REVIEW_CLASSIFICATION_ENUM} /> : undefined}
                category={review.reviewKindName ? <CustomEnumChipCell value={review.reviewKindName} {...REVIEW_KIND_ENUM} /> : undefined}
                summary={review.summary}
                details={review.details}
              />
            </>
          )}

          <RiskReviewControlsPanel
            rows={controls.rows}
            totalCount={controls.totalCount}
            isLoading={controls.isLoading}
            emptyText={isCreate ? 'No controls are linked to this risk.' : 'No controls are linked to this review.'}
            overflowHint={isCreate ? "Open the risk's Controls tab to see every linked control." : 'Only the first controls linked to this review are listed.'}
            errorText={controls.isError ? 'Linked controls could not be loaded, so this review cannot be saved yet.' : undefined}
          />

          <RiskReviewFollowUpsPanel
            rows={followUps.rows}
            totalCount={followUps.totalCount}
            isLoading={followUps.isLoading}
            canAdd={isCreate || editAllowed}
            onAdd={isCreate ? stageFollowUp : actions.addFollowUpToReview}
          />

          <Panel className="p-4">
            <ReviewDocumentsSection
              reviewId={review?.id}
              isCreate={isCreate}
              isEditAllowed={isCreate || editAllowed}
              onStagedFilesChange={(files) => {
                stagedFilesRef.current = files
                setHasStagedFiles(files.length > 0)
              }}
              onExistingFileIdsChange={(fileIds) => {
                existingFileIdsRef.current = fileIds
              }}
            />
          </Panel>

          {review && (
            <Panel className="p-4">
              <CommentsSection {...comments} />
            </Panel>
          )}
        </form>
      </Form>

      <ReviewDeleteDialog review={review} open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen} onDeleted={onDone} />
    </>
  )
}

export default RiskReviewSheetBody
