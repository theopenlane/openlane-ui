'use client'

import React from 'react'
import { useSearchParams } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { useSmartRouter } from '@/hooks/useSmartRouter'
import { useDiscardGuard } from '@/hooks/useDiscardGuard'
import ViewReviewSheet, { type TReviewOverrideProps } from '@/components/pages/protected/reviews/view-review-sheet'
import ControlReviewSheetBody from './control-review-sheet-body'

type TControlReviewSheetProps = {
  controlId: string
  queryParamKey?: string
  reviewId?: string | null
  onClose?: () => void
}

const ControlReviewSheet: React.FC<TControlReviewSheetProps> = ({ controlId, queryParamKey = 'reviewId', reviewId: reviewIdProp, onClose: onCloseProp }) => {
  const searchParams = useSearchParams()
  const { replace } = useSmartRouter()
  const reviewId = reviewIdProp !== undefined ? reviewIdProp : searchParams.get(queryParamKey)
  const queryClient = useQueryClient()
  const closeSheet = () => {
    queryClient.invalidateQueries({ queryKey: ['controls', controlId, 'associations'] })
    if (onCloseProp) {
      onCloseProp()
    } else {
      replace({ [queryParamKey]: null })
    }
  }
  const { requestClose, setHasUnsavedChanges, discardDialog } = useDiscardGuard(closeSheet)

  if (!reviewId) {
    return discardDialog
  }

  const renderReview = ({ onSeeAllFields }: TReviewOverrideProps): React.ReactNode => (
    <ControlReviewSheetBody key={reviewId} controlId={controlId} reviewId={reviewId} onClose={requestClose} onUnsavedChangesChange={setHasUnsavedChanges} onSeeAllFields={onSeeAllFields} />
  )

  return (
    <>
      <ViewReviewSheet entityId={reviewId} onClose={requestClose} renderOverride={renderReview} subject={{ kind: 'control', id: controlId }} />
      {discardDialog}
    </>
  )
}

export default ControlReviewSheet
