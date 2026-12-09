import { ReviewReviewStatus, type CreateReviewInput, type UpdateReviewInput } from '@repo/codegen/src/schema'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { type ReviewsNodeNonNull } from '@/lib/graphql-hooks/review'

export type TReviewApprovalAction = 'draft' | 'save' | 'complete' | 'completeAndApprove' | 'approve'

export type TStoredReviewState = Pick<ReviewsNodeNonNull, 'id' | 'status' | 'approved' | 'approvedAt' | 'reviewedAt'>

const STATUS_BY_ACTION: Partial<Record<TReviewApprovalAction, ReviewReviewStatus>> = {
  draft: ReviewReviewStatus.IN_PROGRESS,
  complete: ReviewReviewStatus.COMPLETED,
  completeAndApprove: ReviewReviewStatus.COMPLETED,
}

const approvesReview = (action: TReviewApprovalAction) => action === 'approve' || action === 'completeAndApprove'

export const buildReviewActionCreateInput = (action: TReviewApprovalAction, now: string): Pick<CreateReviewInput, 'status' | 'approved' | 'approvedAt' | 'reviewedAt'> => {
  const status = STATUS_BY_ACTION[action] ?? ReviewReviewStatus.IN_PROGRESS
  const approved = approvesReview(action)

  return {
    status,
    approved,
    ...(approved ? { approvedAt: now } : {}),
    ...(status === ReviewReviewStatus.COMPLETED ? { reviewedAt: now } : {}),
  }
}

export const buildCreatedReviewState = (id: string, action: TReviewApprovalAction, now: string): TStoredReviewState => {
  const input = buildReviewActionCreateInput(action, now)
  return { id, status: input.status ?? null, approved: !!input.approved, approvedAt: input.approvedAt ?? null, reviewedAt: input.reviewedAt ?? null }
}

export const buildReviewStatusChangeInput = (status: ReviewReviewStatus, stored: TStoredReviewState | null | undefined, now: string): UpdateReviewInput => {
  const isCompleted = status === ReviewReviewStatus.COMPLETED

  return {
    ...(status !== stored?.status ? { status } : {}),
    ...(isCompleted && !stored?.reviewedAt ? { reviewedAt: now } : {}),
    ...(!isCompleted && stored?.reviewedAt ? { clearReviewedAt: true } : {}),
    ...(!isCompleted && stored?.approved ? { approved: false } : {}),
    ...(!isCompleted && stored?.approvedAt ? { clearApprovedAt: true } : {}),
  }
}

const STATUS_TRANSITION_FIELD_GROUPS: (keyof UpdateReviewInput)[][] = [['reviewedAt', 'clearReviewedAt'], ['approved'], ['approvedAt', 'clearApprovedAt']]

export const withReviewStatusTransition = (input: UpdateReviewInput, stored: TStoredReviewState | null | undefined, now: string): UpdateReviewInput => {
  if (!input.status || input.status === stored?.status) {
    return input
  }

  const transition = buildReviewStatusChangeInput(input.status, stored, now)
  STATUS_TRANSITION_FIELD_GROUPS.filter((group) => group.some((key) => key in input)).forEach((group) => group.forEach((key) => delete transition[key]))

  return { ...transition, ...input }
}

export const buildReviewActionUpdateInput = (action: TReviewApprovalAction, stored: TStoredReviewState | null | undefined, now: string): UpdateReviewInput => {
  const nextStatus = STATUS_BY_ACTION[action]

  return {
    ...(nextStatus ? buildReviewStatusChangeInput(nextStatus, stored, now) : {}),
    ...(approvesReview(action) && !stored?.approved ? { approved: true, approvedAt: now } : {}),
  }
}

export const reviewActionNotification = (action: TReviewApprovalAction, didCreate: boolean) => {
  const nextStatus = STATUS_BY_ACTION[action]

  return {
    title: action === 'draft' ? 'Draft saved' : didCreate ? 'Review created' : 'Review updated',
    description: approvesReview(action) ? 'The review has been saved and approved.' : nextStatus ? `The review has been saved as ${getEnumLabel(nextStatus)}.` : 'Your changes have been saved.',
  }
}
