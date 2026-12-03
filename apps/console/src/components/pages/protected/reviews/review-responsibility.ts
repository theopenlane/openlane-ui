import { type Session } from 'next-auth'
import { type CreateReviewInput, type UpdateReviewInput } from '@repo/codegen/src/schema'
import { normalizeEntityData, normalizeResponsibilityField, responsibilityTargetFor, type ResponsibilityFieldInput } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'
import { isImpersonation } from '@/lib/authz/utils'
import { type ReviewDetailNode } from '@/lib/graphql-hooks/review'

const reviewResponsibilityTarget = responsibilityTargetFor<UpdateReviewInput>()

export const REVIEW_INTERNAL_OWNER = reviewResponsibilityTarget('internalOwner')
export const REVIEW_DELEGATE = reviewResponsibilityTarget('delegate', 'delegateName')
export const REVIEW_REVIEWER = reviewResponsibilityTarget('reviewedBy')

export const REVIEW_BULK_RESPONSIBILITY_FIELDS = { internalOwner: REVIEW_INTERNAL_OWNER }

type TReviewedBySource = Pick<ReviewDetailNode, 'reviewedBy' | 'reviewedByUser' | 'reviewedByGroup' | 'reviewedByIdentityHolder'>

export const getReviewedBySource = (review: TReviewedBySource) =>
  ({ personnel: review.reviewedByIdentityHolder, user: review.reviewedByUser, group: review.reviewedByGroup, stringValue: review.reviewedBy }) satisfies ResponsibilityFieldInput

export const normalizeReviewData = (data: ReviewDetailNode) =>
  normalizeEntityData(data, {
    internalOwner: { personnel: data.internalOwnerIdentityHolder, user: data.internalOwnerUser, group: data.internalOwnerGroup, stringValue: data.internalOwner },
    delegate: { personnel: data.delegateIdentityHolder, user: data.delegateUser, group: data.delegateGroup, stringValue: data.delegateName },
    reviewedBy: getReviewedBySource(data),
  })

export const reviewedByDisplayName = (review: TReviewedBySource) => normalizeResponsibilityField(getReviewedBySource(review))?.displayName

export const sessionReviewerUserId = (session: Session | null | undefined) => (isImpersonation(session) ? undefined : session?.user?.userId || undefined)

export const sessionReviewedByInput = (session: Session | null | undefined): Pick<CreateReviewInput, 'reviewedByUserID'> => {
  const reviewedByUserID = sessionReviewerUserId(session)
  return reviewedByUserID ? { reviewedByUserID } : {}
}
