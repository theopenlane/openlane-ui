import { type ReviewWhereInput } from '@repo/codegen/src/schema'
import { type ReviewDetailNode, type ReviewsNodeNonNull } from '@/lib/graphql-hooks/review'
import { isRecord } from '@/utils/type-guards'
import { REVIEW_KIND_NAMES } from './review-kinds'

export const ACCESS_REVIEW_METADATA_KEY = 'accessReview'

export const accessReviewMetadata = (directoryName: string) => ({ [ACCESS_REVIEW_METADATA_KEY]: { directoryName } })

const accessReviewDetails = (metadata: unknown): Record<string, unknown> => {
  const details = isRecord(metadata) ? metadata[ACCESS_REVIEW_METADATA_KEY] : undefined
  return isRecord(details) ? details : {}
}

export const accessReviewDirectoryName = (review: Pick<ReviewDetailNode, 'metadata'> | null | undefined): string | null => {
  const { directoryName } = accessReviewDetails(review?.metadata)
  return typeof directoryName === 'string' && directoryName.trim() ? directoryName : null
}

export const accessReviewFollowUpTaskId = (metadata: unknown): string | null => {
  const { followUpTaskID } = accessReviewDetails(metadata)
  return typeof followUpTaskID === 'string' && followUpTaskID ? followUpTaskID : null
}

export const accessReviewIncludesInactive = (metadata: unknown): boolean => accessReviewDetails(metadata).includeInactive === true

type TAccessReviewDetailsPatch = { followUpTaskID?: string; includeInactive?: boolean }

export const withAccessReviewDetails = (metadata: unknown, patch: TAccessReviewDetailsPatch): Record<string, unknown> => ({
  ...(isRecord(metadata) ? metadata : {}),
  [ACCESS_REVIEW_METADATA_KEY]: { ...accessReviewDetails(metadata), ...patch },
})

export const ACCESS_REVIEW_KIND_WHERE = { reviewKindNameEqualFold: REVIEW_KIND_NAMES.userAccess } satisfies ReviewWhereInput

export const NOT_ACCESS_REVIEW_KIND_WHERE = { or: [{ reviewKindNameIsNil: true }, { not: ACCESS_REVIEW_KIND_WHERE }] } satisfies ReviewWhereInput

export const hasAccessReviewKind = ({ reviewKindName }: Pick<ReviewsNodeNonNull, 'reviewKindName'>): boolean => reviewKindName?.trim().toLowerCase() === REVIEW_KIND_NAMES.userAccess.toLowerCase()

export const accessReviewHref = (reviewId: string) => `/exposure/reviews/access/${encodeURIComponent(reviewId)}`
