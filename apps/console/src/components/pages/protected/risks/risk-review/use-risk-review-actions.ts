import { useRef, useState, type RefObject } from 'react'
import { useSession } from 'next-auth/react'
import { type UseFormReturn } from 'react-hook-form'
import { ReviewReviewStatus, type CreateReviewInput, type UpdateReviewInput, type UpdateRiskInput } from '@repo/codegen/src/schema'
import { useCreateReview, useUpdateReview, type ReviewDetailNode } from '@/lib/graphql-hooks/review'
import { useCreateTask } from '@/lib/graphql-hooks/task'
import { useUpdateRisk } from '@/lib/graphql-hooks/risk'
import { REVIEW_CLASSIFICATION_ENUM, REVIEW_KIND_ENUM, TASK_KIND_ENUM, useWritableEnumName } from '@/lib/graphql-hooks/custom-type-enum'
import { useDirtyInput } from '@/hooks/useDirtyInput'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { plateToHtmlOrNull } from '@/components/shared/plate/plate-utils'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import { sessionReviewedByInput, sessionReviewerUserId } from '@/components/pages/protected/reviews/review-responsibility'
import {
  buildCreatedReviewState,
  buildReviewActionCreateInput,
  buildReviewActionUpdateInput,
  buildReviewStatusChangeInput,
  reviewActionNotification,
  type TReviewApprovalAction,
  type TStoredReviewState,
} from '@/components/pages/protected/reviews/common/review-approval-actions'
import { type TFollowUpDraft } from './risk-review-follow-ups-panel'
import { RISK_FOLLOW_UP_TASK_KIND, RISK_FROM_REVIEW_UPDATE_FIELDS, RISK_REVIEW_UPDATE_FIELDS, type TRiskReviewRisk } from './risk-review-utils'
import { type RiskReviewFormData } from './use-risk-review-form-schema'

type TUseRiskReviewActionsArgs = {
  risk: TRiskReviewRisk
  review?: ReviewDetailNode
  form: UseFormReturn<RiskReviewFormData>
  canEditRisk: boolean
  linkedControlIds: { controlIDs: string[]; subcontrolIDs: string[] }
  stagedFollowUps: TFollowUpDraft[]
  stagedFilesRef: RefObject<File[]>
  existingFileIdsRef: RefObject<string[]>
  onSaved: () => void
}

type TReviewerSource = Pick<ReviewDetailNode, 'reviewedBy' | 'reviewedByUser' | 'reviewedByGroup' | 'reviewedByIdentityHolder'>

const completesReview = (action: TReviewApprovalAction, existing?: Pick<ReviewDetailNode, 'status'>) =>
  (action === 'complete' || action === 'completeAndApprove') && existing?.status !== ReviewReviewStatus.COMPLETED

const hasReviewer = (review: TReviewerSource) => !!(review.reviewedBy || review.reviewedByUser || review.reviewedByGroup || review.reviewedByIdentityHolder)

export const useRiskReviewActions = ({ risk, review, form, canEditRisk, linkedControlIds, stagedFollowUps, stagedFilesRef, existingFileIdsRef, onSaved }: TUseRiskReviewActionsArgs) => {
  const { data: session } = useSession()
  const { successNotification, errorNotification } = useNotification()
  const plateEditorHelper = usePlateEditor()
  const buildDirtyInput = useDirtyInput(form)
  const [pendingAction, setPendingAction] = useState<TReviewApprovalAction | null>(null)
  const createdTaskIdsRef = useRef(new Map<TFollowUpDraft, string>())
  const createdReviewRef = useRef<TStoredReviewState | null>(null)
  const unlinkedFollowUpIdRef = useRef<string | null>(null)

  const { mutateAsync: createReview } = useCreateReview()
  const { mutateAsync: updateReview } = useUpdateReview()
  const { mutateAsync: createTask } = useCreateTask()
  const { mutateAsync: updateRisk } = useUpdateRisk()
  const writableClassification = useWritableEnumName(REVIEW_CLASSIFICATION_ENUM)
  const writableKind = useWritableEnumName(REVIEW_KIND_ENUM)
  const writableTaskKind = useWritableEnumName(TASK_KIND_ENUM)

  const reportError = (error: unknown) => errorNotification({ title: 'Error', description: parseErrorMessage(error) })

  const withReviewerOnCompletion = (input: UpdateReviewInput, existing: TReviewerSource): UpdateReviewInput =>
    input.status === ReviewReviewStatus.COMPLETED && !hasReviewer(existing) ? { ...input, ...sessionReviewedByInput(session) } : input

  const createFollowUpTask = async ({ title, details, assigneeID, due }: TFollowUpDraft) => {
    const taskKindName = writableTaskKind(RISK_FOLLOW_UP_TASK_KIND)
    const result = await createTask({
      input: {
        title,
        riskIDs: [risk.id],
        ...(details ? { details } : {}),
        ...(assigneeID ? { assigneeID } : {}),
        ...(due ? { due: due.toISOString() } : {}),
        ...(taskKindName ? { taskKindName } : {}),
      },
    })
    return result.createTask.task.id
  }

  const createStagedFollowUps = async () => {
    for (const draft of stagedFollowUps) {
      if (!createdTaskIdsRef.current.has(draft)) {
        createdTaskIdsRef.current.set(draft, await createFollowUpTask(draft))
      }
    }
    return stagedFollowUps.flatMap((draft) => createdTaskIdsRef.current.get(draft) ?? [])
  }

  const updateRiskFromForm = async (formData: RiskReviewFormData, reviewedAt?: string) => {
    if (!canEditRisk) return false
    const changed = await buildDirtyInput<UpdateRiskInput>(formData, RISK_FROM_REVIEW_UPDATE_FIELDS)
    const input: UpdateRiskInput = reviewedAt ? { ...changed, lastReviewedAt: reviewedAt } : changed
    if (Object.keys(input).length === 0) return false
    await updateRisk({ updateRiskId: risk.id, input })
    return true
  }

  const createFromForm = async (formData: RiskReviewFormData, action: TReviewApprovalAction, now: string) => {
    const created = createdReviewRef.current
    if (created) {
      const input = buildReviewActionUpdateInput(action, created, now)
      if (Object.keys(input).length > 0) {
        await updateReview({ updateReviewId: created.id, input })
      }
      return
    }

    const taskIDs = await createStagedFollowUps()
    const details = await plateToHtmlOrNull(formData.details, plateEditorHelper)
    const ownerUserID = sessionReviewerUserId(session)
    const reviewKindName = writableKind(formData.reviewKindName)
    const reviewClassificationName = writableClassification(formData.reviewClassificationName)
    const summary = formData.summary?.trim()

    const input: CreateReviewInput = {
      title: formData.title,
      ...buildReviewActionCreateInput(action, now),
      reportedAt: now,
      riskIDs: [risk.id],
      ...sessionReviewedByInput(session),
      ...(ownerUserID ? { internalOwnerUserID: ownerUserID } : {}),
      ...(linkedControlIds.controlIDs.length > 0 ? { controlIDs: linkedControlIds.controlIDs } : {}),
      ...(linkedControlIds.subcontrolIDs.length > 0 ? { subcontrolIDs: linkedControlIds.subcontrolIDs } : {}),
      ...(taskIDs.length > 0 ? { taskIDs } : {}),
      ...(reviewKindName ? { reviewKindName } : {}),
      ...(reviewClassificationName ? { reviewClassificationName } : {}),
      ...(summary ? { summary } : {}),
      ...(details ? { details } : {}),
      ...(existingFileIdsRef.current.length > 0 ? { fileIDs: existingFileIdsRef.current } : {}),
    }

    const result = await createReview({ input, reviewFiles: stagedFilesRef.current.length > 0 ? stagedFilesRef.current : undefined })
    createdReviewRef.current = buildCreatedReviewState(result.createReview.review.id, action, now)
    stagedFilesRef.current = []
    existingFileIdsRef.current = []
  }

  const updateFromForm = async (existing: ReviewDetailNode, formData: RiskReviewFormData, action: TReviewApprovalAction, now: string) => {
    const changed = await buildDirtyInput<UpdateReviewInput>(formData, RISK_REVIEW_UPDATE_FIELDS)
    const input = withReviewerOnCompletion({ ...changed, ...buildReviewActionUpdateInput(action, existing, now) }, existing)
    if (Object.keys(input).length === 0) return false
    await updateReview({ updateReviewId: existing.id, input })
    return true
  }

  const submit = async (formData: RiskReviewFormData, action: TReviewApprovalAction) => {
    if (pendingAction) return
    setPendingAction(action)
    const now = new Date().toISOString()

    try {
      const didSaveReview = review ? await updateFromForm(review, formData, action, now) : (await createFromForm(formData, action, now), true)
      const didSaveRisk = await updateRiskFromForm(formData, completesReview(action, review) ? now : undefined)

      if (didSaveReview || didSaveRisk) {
        successNotification(reviewActionNotification(action, !review))
      } else {
        form.reset()
      }
      onSaved()
    } catch (error) {
      reportError(error)
    } finally {
      setPendingAction(null)
    }
  }

  const updateReviewInline = async (buildInput: (existing: ReviewDetailNode, now: string) => UpdateReviewInput, successTitle = 'Review updated') => {
    if (!review) return false
    const input = withReviewerOnCompletion(buildInput(review, new Date().toISOString()), review)
    if (Object.keys(input).length === 0) return true
    try {
      await updateReview({ updateReviewId: review.id, input })
      successNotification({ title: successTitle })
      return true
    } catch (error) {
      reportError(error)
      return false
    }
  }

  const changeStatus = async (status: ReviewReviewStatus) => {
    const now = new Date().toISOString()
    const didUpdate = await updateReviewInline((existing) => buildReviewStatusChangeInput(status, existing, now))
    if (didUpdate && canEditRisk && status === ReviewReviewStatus.COMPLETED && review?.status !== ReviewReviewStatus.COMPLETED) {
      await updateRisk({ updateRiskId: risk.id, input: { lastReviewedAt: now } }).catch(reportError)
    }
    return didUpdate
  }

  const approve = async () => {
    await updateReviewInline((existing, now) => buildReviewActionUpdateInput('approve', existing, now), 'Review approved')
  }

  const requestChanges = (message: string) =>
    updateReviewInline((existing, now) => ({ ...buildReviewStatusChangeInput(ReviewReviewStatus.IN_PROGRESS, existing, now), addComment: { text: message } }), 'Changes requested')

  const updateReviewFields = (input: UpdateReviewInput) => updateReviewInline(() => input)

  const addFollowUpToReview = async (draft: TFollowUpDraft) => {
    if (!review) return false
    try {
      const taskId = unlinkedFollowUpIdRef.current ?? (await createFollowUpTask(draft))
      unlinkedFollowUpIdRef.current = taskId
      await updateReview({ updateReviewId: review.id, input: { addTaskIDs: [taskId] } })
      unlinkedFollowUpIdRef.current = null
      successNotification({ title: 'Follow-up added' })
      return true
    } catch (error) {
      reportError(error)
      return false
    }
  }

  return { pendingAction, submit, updateReviewFields, changeStatus, approve, requestChanges, addFollowUpToReview }
}
