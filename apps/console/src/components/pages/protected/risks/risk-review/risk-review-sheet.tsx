'use client'

import React, { useState } from 'react'
import { Sheet, SheetContent } from '@repo/ui/sheet'
import { useGetReviewAssociations, useReview } from '@/lib/graphql-hooks/review'
import { useDiscardGuard } from '@/hooks/useDiscardGuard'
import { getEdgeIds } from '@/components/shared/object-association/utils'
import { GenericDetailsSheetSkeleton } from '@/components/shared/crud-base/skeleton/details-sheet-skeleton'
import ViewReviewSheet, { type TReviewOverrideProps } from '@/components/pages/protected/reviews/view-review-sheet'
import RiskReviewSheetBody from './risk-review-sheet-body'
import { type TRiskReviewRisk } from './risk-review-utils'

type TRiskReviewSheetProps = {
  risk: TRiskReviewRisk
  reviewId?: string
  canEditRisk: boolean
  onClose: () => void
}

const useIsRiskStillLinked = (reviewId: string | undefined, riskId: string, hasShownAllFields: boolean) => {
  const { data } = useGetReviewAssociations(hasShownAllFields ? reviewId : undefined)
  const linkedRiskIds = data?.review?.risks ? getEdgeIds(data.review.risks.edges) : undefined
  return !linkedRiskIds || linkedRiskIds.includes(riskId)
}

const RiskReviewSheet: React.FC<TRiskReviewSheetProps> = ({ risk, reviewId, canEditRisk, onClose }) => {
  const { requestClose, close, setHasUnsavedChanges, discardDialog } = useDiscardGuard(onClose)
  const [hasShownAllFields, setHasShownAllFields] = useState(false)
  const { data, isPending, isPlaceholderData } = useReview(reviewId)
  const review = reviewId && data?.review?.id === reviewId ? data.review : undefined
  const isRiskLinked = useIsRiskStillLinked(reviewId, risk.id, hasShownAllFields)
  const bodyProps = { risk, canEditRisk, onClose: requestClose, onDone: close, onUnsavedChangesChange: setHasUnsavedChanges }

  const renderExistingReview = ({ onSeeAllFields }: TReviewOverrideProps): React.ReactNode => {
    if (!review) {
      return isPending || isPlaceholderData ? <GenericDetailsSheetSkeleton /> : <p className="p-4 text-sm text-muted-foreground">This review could not be found.</p>
    }

    if (!isRiskLinked) {
      return undefined
    }

    const seeAllFields = () => {
      setHasShownAllFields(true)
      onSeeAllFields()
    }

    return <RiskReviewSheetBody key={review.id} {...bodyProps} review={review} onSeeAllFields={seeAllFields} />
  }

  return (
    <>
      {reviewId ? (
        <ViewReviewSheet entityId={reviewId} onClose={requestClose} renderOverride={renderExistingReview} />
      ) : (
        <Sheet open onOpenChange={(next) => (next ? undefined : requestClose())}>
          <SheetContent minWidth={640} className="flex flex-col">
            <RiskReviewSheetBody {...bodyProps} />
          </SheetContent>
        </Sheet>
      )}
      {discardDialog}
    </>
  )
}

export default RiskReviewSheet
