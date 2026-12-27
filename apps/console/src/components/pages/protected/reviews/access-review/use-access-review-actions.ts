import { useRef } from 'react'
import { useSession } from 'next-auth/react'
import { ReviewReviewStatus, TaskTaskStatus, type UpdateReviewInput } from '@repo/codegen/src/schema'
import { useExclusiveAction } from '@/hooks/useExclusiveAction'
import { useNotification } from '@/hooks/useNotification'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useHasObjectType } from '@/lib/subscription-plan/hooks/use-module-access'
import { type TAccessReviewAccount } from '@/lib/graphql-hooks/directory-account'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { useReview, useReviewFollowUps, useUpdateReview, useUploadReviewFiles, type ReviewDetailNode } from '@/lib/graphql-hooks/review'
import { useCreateTask, useUpdateTask } from '@/lib/graphql-hooks/task'
import { parseErrorMessage, UserFacingError } from '@/utils/graphQlErrorMatcher'
import { getEdgeIds } from '@/components/shared/object-association/utils'
import { getReviewedBySource, sessionReviewedByInput } from '@/components/pages/protected/reviews/review-responsibility'
import { normalizeResponsibilityField } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'
import { useStampLinkedRisks } from '@/components/pages/protected/reviews/hooks/use-review-status-update'
import { buildReviewActionUpdateInput, reviewActionNotification } from '@/components/pages/protected/reviews/common/review-approval-actions'
import { UTF8_BOM } from '@/utils/exportToCSV'
import {
  accessReviewCsv,
  accessReviewFileName,
  countDecided,
  buildAccessReviewRows,
  defaultAccessReviewSummary,
  followUpItems,
  rowsInScope,
  scopeIncludesInactive,
  followUpTitle,
  withDecisions,
  type TFollowUpItem,
} from './access-review-accounts'
import { accessReviewFollowUpTaskId, accessReviewIncludesInactive, withAccessReviewDetails } from '@/components/pages/protected/reviews/common/access-review-target'
import { countDecisions, mergeDecisions, parseDecisions, toReviewMetadata } from './access-review-decisions'
import { followUpChecklist, type TAccessFollowUp } from './access-review-follow-up'
import { type TAccessReviewDraft } from './use-access-review-draft'

type TAccessReviewAction = 'draft' | 'complete' | 'completeAndApprove' | 'approve'

type TControlSelection = { controlIDs: string[]; subcontrolIDs: string[] }

type TCompletion = TControlSelection & {
  writtenSummary: string | null
  followUp: TAccessFollowUp
}

type TUseAccessReviewActionsArgs = {
  review: ReviewDetailNode
  directoryName: string
  draft: TAccessReviewDraft
  loadAccounts: () => Promise<TAccessReviewAccount[]>
  withPersonnel: boolean
}

const summaryInput = (summary: string): UpdateReviewInput => (summary.trim() ? { summary: summary.trim() } : { clearSummary: true })

export const controlLinkInput = (review: ReviewDetailNode, { controlIDs, subcontrolIDs }: TControlSelection): Pick<UpdateReviewInput, 'addControlIDs' | 'addSubcontrolIDs'> => {
  const linkedIds = new Set([...getEdgeIds(review.controls?.edges), ...getEdgeIds(review.subcontrols?.edges)])
  const addControlIDs = controlIDs.filter((id) => !linkedIds.has(id))
  const addSubcontrolIDs = subcontrolIDs.filter((id) => !linkedIds.has(id))
  return { ...(addControlIDs.length > 0 ? { addControlIDs } : {}), ...(addSubcontrolIDs.length > 0 ? { addSubcontrolIDs } : {}) }
}

export const useAccessReviewUpdates = (reviewId: string) => {
  const { successNotification, errorNotification } = useNotification()
  const { refetch } = useReview(reviewId)
  const { mutateAsync: updateReview } = useUpdateReview()
  const { pending: pendingAction, runExclusive } = useExclusiveAction<TAccessReviewAction>()

  const loadReview = async () => {
    const latest = (await refetch({ throwOnError: true })).data?.review
    if (!latest) throw new UserFacingError('This review could not be loaded. Please try again.')
    return latest
  }

  const run = (action: TAccessReviewAction, perform: () => Promise<void>) =>
    runExclusive(action, async () => {
      try {
        await perform()
        successNotification(reviewActionNotification(action, false))
      } catch (error) {
        errorNotification({ title: 'Error', description: parseErrorMessage(error) })
      }
    })

  const approve = () =>
    run('approve', async () => {
      const latest = await loadReview()
      await updateReview({ updateReviewId: reviewId, input: buildReviewActionUpdateInput('approve', latest, new Date().toISOString()) })
    })

  const updateFields = async (input: UpdateReviewInput): Promise<boolean> => {
    try {
      await updateReview({ updateReviewId: reviewId, input })
      successNotification({ title: 'Review updated' })
      return true
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
      return false
    }
  }

  return { pendingAction, run, loadReview, updateReview, refetch, approve, updateFields }
}

export const useAccessReviewActions = ({ review, directoryName, draft, loadAccounts, withPersonnel }: TUseAccessReviewActionsArgs) => {
  const { data: session } = useSession()
  const { convertToHtml } = usePlateEditor()
  const { pendingAction, run, loadReview, updateReview, refetch, updateFields } = useAccessReviewUpdates(review.id)
  const { mutateAsync: uploadReview } = useUploadReviewFiles()
  const { mutateAsync: createTask } = useCreateTask()
  const { mutateAsync: updateTask } = useUpdateTask()
  const stampLinkedRisks = useStampLinkedRisks(review.id)
  const hasTasks = useHasObjectType(ObjectTypes.TASK)
  const { refetch: refetchFollowUps } = useReviewFollowUps(hasTasks ? review.id : null)
  const followUpTaskIdRef = useRef<string | null>(null)

  const loadOpenReview = async () => {
    const latest = await loadReview()
    if (latest.status === ReviewReviewStatus.COMPLETED) throw new UserFacingError('This review was already completed by someone else.')
    return latest
  }

  const settleAfterRefresh = async ({ edits, summaryEdit, includeInactiveEdit }: Pick<TAccessReviewDraft, 'edits' | 'summaryEdit' | 'includeInactiveEdit'>) => {
    const { isSuccess } = await refetch({ cancelRefetch: false })
    if (isSuccess) draft.settleSaved(edits, summaryEdit, includeInactiveEdit)
  }

  const saveDraft = () =>
    run('draft', async () => {
      const { edits, summaryEdit, includeInactiveEdit } = draft
      draft.commitNote()
      const latest = await loadOpenReview()
      const input: UpdateReviewInput = {
        ...(draft.hasEdits || includeInactiveEdit !== null
          ? {
              metadata: toReviewMetadata(
                includeInactiveEdit === null ? latest.metadata : withAccessReviewDetails(latest.metadata, { includeInactive: includeInactiveEdit }),
                mergeDecisions(parseDecisions(latest.metadata), edits),
              ),
            }
          : {}),
        ...(summaryEdit !== null ? summaryInput(summaryEdit) : {}),
        ...buildReviewActionUpdateInput('draft', latest, new Date().toISOString()),
      }
      await updateReview({ updateReviewId: review.id, input })
      await settleAfterRefresh({ edits, summaryEdit, includeInactiveEdit })
    })

  const saveFollowUpTask = async (metadata: unknown, items: TFollowUpItem[], { assigneeID, due }: TAccessFollowUp): Promise<unknown> => {
    const knownTaskIds = [accessReviewFollowUpTaskId(metadata), followUpTaskIdRef.current]
    const { data } = await refetchFollowUps({ throwOnError: true })
    const linkedTask = getNodes(data?.review?.tasks).find(({ id }) => knownTaskIds.includes(id))

    if (items.length === 0) {
      if (linkedTask) await updateTask({ updateTaskId: linkedTask.id, input: { status: TaskTaskStatus.WONT_DO } })
      return metadata
    }

    const fields = { title: followUpTitle(directoryName, items.length), details: (await convertToHtml(followUpChecklist(items))) ?? '', assigneeID, due: due?.toISOString() }
    const existingTaskId = linkedTask?.id ?? followUpTaskIdRef.current
    if (existingTaskId) {
      await updateTask({
        updateTaskId: existingTaskId,
        input: {
          ...fields,
          ...(assigneeID ? {} : { clearAssignee: true }),
          ...(due ? {} : { clearDue: true }),
          ...(linkedTask?.status === TaskTaskStatus.WONT_DO ? { status: TaskTaskStatus.OPEN } : {}),
        },
      })
    }
    const taskId = existingTaskId ?? (await createTask({ input: fields })).createTask.task.id
    followUpTaskIdRef.current = taskId
    if (linkedTask) return metadata

    const linkedMetadata = withAccessReviewDetails(metadata, { followUpTaskID: taskId })
    await updateReview({ updateReviewId: review.id, input: { addTaskIDs: [taskId], metadata: linkedMetadata } })
    return linkedMetadata
  }

  const complete = (action: 'complete' | 'completeAndApprove', { writtenSummary, followUp, ...controls }: TCompletion) =>
    run(action, async () => {
      const { edits, summaryEdit, includeInactive, includeInactiveEdit } = draft
      const latest = await loadOpenReview()
      if ((includeInactiveEdit ?? accessReviewIncludesInactive(latest.metadata)) !== includeInactive) {
        throw new UserFacingError('Someone else changed which accounts this review includes. Go back to accounts to check them.')
      }
      const rows = rowsInScope(buildAccessReviewRows(await loadAccounts(), withPersonnel), scopeIncludesInactive(includeInactive, withPersonnel))
      const finalRows = withDecisions(rows, mergeDecisions(parseDecisions(latest.metadata), edits))
      if (finalRows.length === 0 || countDecided(finalRows) < finalRows.length) {
        throw new UserFacingError('Some accounts still need a decision. Go back to accounts to finish them.')
      }

      const items = followUpItems(finalRows)
      const metadata = hasTasks ? await saveFollowUpTask(latest.metadata, items, followUp) : latest.metadata
      const now = new Date()
      const decisions = Object.fromEntries(finalRows.flatMap(({ key, name, decision }) => (decision ? [[key, { ...decision, name }] as const] : [])))
      const file = new File([UTF8_BOM, accessReviewCsv(finalRows, directoryName)], accessReviewFileName(directoryName, now), { type: 'text/csv' })

      await uploadReview({
        updateReviewId: review.id,
        input: {
          ...buildReviewActionUpdateInput(action, latest, now.toISOString()),
          ...summaryInput(writtenSummary ?? defaultAccessReviewSummary(directoryName, finalRows.length, countDecisions(Object.values(decisions)))),
          metadata: toReviewMetadata(withAccessReviewDetails(metadata, { includeInactive: scopeIncludesInactive(includeInactive, withPersonnel) }), decisions),
          ...(normalizeResponsibilityField(getReviewedBySource(latest)) ? {} : sessionReviewedByInput(session)),
          ...controlLinkInput(latest, controls),
        },
        reviewFiles: [file],
      })
      await stampLinkedRisks(now.toISOString())
      await settleAfterRefresh({ edits, summaryEdit, includeInactiveEdit })
    })

  return { pendingAction, saveDraft, complete, updateFields }
}
