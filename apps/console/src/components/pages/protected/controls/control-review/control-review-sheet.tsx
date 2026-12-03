'use client'

import React, { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Sheet, SheetContent } from '@repo/ui/sheet'
import { useSmartRouter } from '@/hooks/useSmartRouter'
import CancelDialog from '@/components/shared/cancel-dialog/cancel-dialog'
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
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [isDiscardOpen, setIsDiscardOpen] = useState(false)

  const close = () => {
    setHasUnsavedChanges(false)
    if (onCloseProp) {
      onCloseProp()
      return
    }
    replace({ [queryParamKey]: null })
  }

  const requestClose = () => (hasUnsavedChanges ? setIsDiscardOpen(true) : close())

  const confirmDiscard = () => {
    setIsDiscardOpen(false)
    close()
  }

  return (
    <>
      <Sheet open={!!reviewId} onOpenChange={(next) => (next ? undefined : requestClose())}>
        <SheetContent minWidth={600} className="flex flex-col">
          <ControlReviewSheetBody key={reviewId} controlId={controlId} reviewId={reviewId} onClose={requestClose} onUnsavedChangesChange={setHasUnsavedChanges} />
        </SheetContent>
      </Sheet>
      <CancelDialog isOpen={isDiscardOpen} onConfirm={confirmDiscard} onCancel={() => setIsDiscardOpen(false)} />
    </>
  )
}

export default ControlReviewSheet
