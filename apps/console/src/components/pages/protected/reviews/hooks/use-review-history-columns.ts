import { useMemo } from 'react'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { type ReviewsNodeNonNull } from '@/lib/graphql-hooks/review'
import { getReviewHistoryColumns, type TReviewHistoryVariant } from '@/components/pages/protected/reviews/common/risk-review-config'

export const useReviewHistoryColumns = (reviews: ReviewsNodeNonNull[], variant: TReviewHistoryVariant) => {
  const { authorMaps } = useAuthorMaps(reviews.flatMap((review) => [review.reviewedByUser?.id, ...getNodes(review.latestComments).map((comment) => comment.createdBy)]))

  return useMemo(() => getReviewHistoryColumns(authorMaps, variant), [authorMaps, variant])
}
