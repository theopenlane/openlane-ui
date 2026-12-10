import { ObjectTypes } from '@repo/codegen/src/type-names'
import { ReviewReviewStatus, type UpdateReviewInput } from '@repo/codegen/src/schema'
import { type ReviewDetailNode, useGetReviewAssociations, useUpdateReview } from '@/lib/graphql-hooks/review'
import { useUpdateRisk } from '@/lib/graphql-hooks/risk'
import { getEdgeIds } from '@/components/shared/object-association/utils'
import { useCanEditObjects } from '@/lib/authz/use-can-edit-objects'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { withReviewStatusTransition } from '../common/review-approval-actions'

export const useReviewStatusUpdate = (review: ReviewDetailNode | undefined, enabled: boolean) => {
  const { errorNotification } = useNotification()
  const { mutateAsync: updateReview, isPending } = useUpdateReview()
  const { mutateAsync: updateRisk } = useUpdateRisk()
  const { data: associations } = useGetReviewAssociations(enabled ? review?.id : undefined)
  const linkedRiskIds = getEdgeIds(associations?.review?.risks?.edges)
  const canEditRisk = useCanEditObjects(ObjectTypes.RISK, linkedRiskIds)

  const stampLinkedRisks = async (lastReviewedAt: string) => {
    const results = await Promise.allSettled(linkedRiskIds.filter(canEditRisk).map((riskId) => updateRisk({ updateRiskId: riskId, input: { lastReviewedAt } })))
    const failure = results.find((result) => result.status === 'rejected')
    if (failure) {
      errorNotification({ title: 'Linked risk not updated', description: parseErrorMessage(failure.reason) })
    }
  }

  const mutateAsync = async ({ id, input }: { id: string; input: UpdateReviewInput }) => {
    const stored = review?.id === id ? review : undefined
    const now = new Date().toISOString()
    const completes = input.status === ReviewReviewStatus.COMPLETED && stored?.status !== ReviewReviewStatus.COMPLETED
    const result = await updateReview({ updateReviewId: id, input: withReviewStatusTransition(input, stored, now) })
    if (completes) {
      await stampLinkedRisks(now)
    }
    return result
  }

  return { isPending, mutateAsync }
}
