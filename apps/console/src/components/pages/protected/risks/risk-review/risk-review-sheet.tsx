'use client'

import React, { useState } from 'react'
import { Sheet, SheetContent } from '@repo/ui/sheet'
import { useReview } from '@/lib/graphql-hooks/review'
import CancelDialog from '@/components/shared/cancel-dialog/cancel-dialog'
import { GenericDetailsSheetSkeleton } from '@/components/shared/crud-base/skeleton/details-sheet-skeleton'
import RiskReviewSheetBody from './risk-review-sheet-body'
import { type TRiskReviewRisk } from './risk-review-utils'

type TRiskReviewSheetProps = {
  risk: TRiskReviewRisk
  reviewId?: string
  canEditRisk: boolean
  onClose: () => void
}

type TRiskReviewSheetContentProps = Omit<TRiskReviewSheetProps, 'onClose'> & {
  onRequestClose: () => void
  onDone: () => void
  onUnsavedChangesChange: (hasUnsavedChanges: boolean) => void
}

const RiskReviewSheetContent: React.FC<TRiskReviewSheetContentProps> = ({ risk, reviewId, canEditRisk, onRequestClose, onDone, onUnsavedChangesChange }) => {
  const { data, isPending, isPlaceholderData } = useReview(reviewId)
  const bodyProps = { risk, canEditRisk, onClose: onRequestClose, onDone, onUnsavedChangesChange }

  if (!reviewId) {
    return <RiskReviewSheetBody {...bodyProps} />
  }

  const review = data?.review?.id === reviewId ? data.review : undefined
  if (review) {
    return <RiskReviewSheetBody key={review.id} {...bodyProps} review={review} />
  }

  return isPending || isPlaceholderData ? <GenericDetailsSheetSkeleton /> : <p className="p-4 text-sm text-muted-foreground">This review could not be found.</p>
}

const RiskReviewSheet: React.FC<TRiskReviewSheetProps> = ({ onClose, ...props }) => {
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [isDiscardOpen, setIsDiscardOpen] = useState(false)
  const requestClose = () => (hasUnsavedChanges ? setIsDiscardOpen(true) : onClose())

  return (
    <>
      <Sheet open onOpenChange={(next) => (next ? undefined : requestClose())}>
        <SheetContent minWidth={640} className="flex flex-col">
          <RiskReviewSheetContent {...props} onRequestClose={requestClose} onDone={onClose} onUnsavedChangesChange={setHasUnsavedChanges} />
        </SheetContent>
      </Sheet>
      <CancelDialog
        isOpen={isDiscardOpen}
        onConfirm={() => {
          setIsDiscardOpen(false)
          onClose()
        }}
        onCancel={() => setIsDiscardOpen(false)}
      />
    </>
  )
}

export default RiskReviewSheet
