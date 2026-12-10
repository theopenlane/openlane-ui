'use client'

import React from 'react'
import { useSession } from 'next-auth/react'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useReview } from '@/lib/graphql-hooks/review'
import { useEntity } from '@/lib/graphql-hooks/entity'
import { useGetRiskById } from '@/lib/graphql-hooks/risk'
import { useObjectPermission } from '@/components/shared/crud-base/use-object-permission'
import { canEdit } from '@/lib/authz/utils'
import { getEdgeIds, getEdgeNodes } from '@/components/shared/object-association/utils'
import { GenericDetailsSheetSkeleton } from '@/components/shared/crud-base/skeleton/details-sheet-skeleton'
import ControlReviewSheetBody from '@/components/pages/protected/controls/control-review/control-review-sheet-body'
import RiskReviewSheetBody from '@/components/pages/protected/risks/risk-review/risk-review-sheet-body'
import VendorReviewSheetBody from '@/components/pages/protected/vendors/detail/tabs/risk-review/vendor-review/vendor-review-sheet-body'
import ViewReviewSheet, { type TReviewOverrideProps } from '@/components/pages/protected/reviews/view-review-sheet'
import { useDiscardGuard } from '@/hooks/useDiscardGuard'
import { resolveReviewSheetTarget } from './review-sheet-target'

type TReviewSheetResolverProps = {
  reviewId: string | null
  onClose: () => void
}

const ReviewSheetResolver: React.FC<TReviewSheetResolverProps> = ({ reviewId, onClose }) => {
  const { data: session } = useSession()
  const { requestClose, close, setHasUnsavedChanges, discardDialog } = useDiscardGuard(onClose)
  const { data: reviewData, isError } = useReview(reviewId || undefined)
  const fetchedReview = reviewData?.review
  const review = reviewId && fetchedReview?.id === reviewId ? fetchedReview : undefined

  const target = resolveReviewSheetTarget({
    reviewKindName: review?.reviewKindName,
    vendorId: getEdgeIds(review?.vendorEntities?.edges)[0],
    riskId: getEdgeIds(review?.riskEdges?.edges)[0],
    controlId: getEdgeIds(review?.controls?.edges)[0] ?? getEdgeNodes(review?.subcontrols?.edges)[0]?.controlID,
  })

  const vendorId = target?.kind === 'vendor' ? target.id : undefined
  const { data: vendorData, isError: isVendorError } = useEntity(vendorId)
  const fetchedVendor = vendorData?.entity
  const vendor = vendorId && fetchedVendor?.id === vendorId ? fetchedVendor : undefined
  const { roles: vendorRoles, isLoading: isLoadingVendorPermission } = useObjectPermission(ObjectTypes.ENTITY, vendorId)

  const riskId = target?.kind === 'risk' ? target.id : undefined
  const { risk: fetchedRisk, isError: isRiskError } = useGetRiskById(riskId ?? null)
  const risk = riskId && fetchedRisk?.id === riskId ? fetchedRisk : undefined
  const { roles: riskRoles, isLoading: isLoadingRiskPermission } = useObjectPermission(ObjectTypes.RISK, riskId)

  const renderContent = ({ onSeeAllFields }: TReviewOverrideProps): React.ReactNode => {
    if (!reviewId) {
      return undefined
    }

    if (!review || !target) {
      return !review && !isError ? <GenericDetailsSheetSkeleton /> : undefined
    }

    const guardProps = { onClose: requestClose, onDone: close, onUnsavedChangesChange: setHasUnsavedChanges }

    switch (target.kind) {
      case 'vendor':
        if (isVendorError) return undefined
        if (!vendor || isLoadingVendorPermission) return <GenericDetailsSheetSkeleton />
        return <VendorReviewSheetBody key={review.id} vendor={vendor} review={review} canEditVendor={canEdit(vendorRoles, session)} onSeeAllFields={onSeeAllFields} {...guardProps} />
      case 'risk':
        if (isRiskError) return undefined
        if (!risk || isLoadingRiskPermission) return <GenericDetailsSheetSkeleton />
        return <RiskReviewSheetBody key={review.id} risk={risk} review={review} canEditRisk={canEdit(riskRoles, session)} onSeeAllFields={onSeeAllFields} {...guardProps} />
      case 'control':
        return <ControlReviewSheetBody controlId={target.id} reviewId={reviewId} onClose={requestClose} onUnsavedChangesChange={setHasUnsavedChanges} onSeeAllFields={onSeeAllFields} />
    }
  }

  return (
    <>
      <ViewReviewSheet entityId={reviewId} onClose={requestClose} renderOverride={renderContent} />
      {discardDialog}
    </>
  )
}

export default ReviewSheetResolver
