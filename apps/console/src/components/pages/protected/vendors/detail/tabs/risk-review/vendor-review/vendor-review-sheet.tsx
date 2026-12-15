'use client'

import React from 'react'
import { Sheet, SheetContent } from '@theopenlane/ui/sheet'
import { type EntityQuery } from '@repo/codegen/src/schema'
import { useReview } from '@/lib/graphql-hooks/review'
import { useDiscardGuard } from '@/hooks/useDiscardGuard'
import { GenericDetailsSheetSkeleton } from '@/components/shared/crud-base/skeleton/details-sheet-skeleton'
import ViewReviewSheet, { type TReviewOverrideProps } from '@/components/pages/protected/reviews/view-review-sheet'
import VendorReviewSheetBody from './vendor-review-sheet-body'

type TVendorReviewSheetProps = {
  vendor: EntityQuery['entity']
  reviewId?: string
  canEditVendor: boolean
  onClose: () => void
}

const VendorReviewSheet: React.FC<TVendorReviewSheetProps> = ({ vendor, reviewId, canEditVendor, onClose }) => {
  const { requestClose, close, setHasUnsavedChanges, discardDialog } = useDiscardGuard(onClose)
  const { data, isPending, isPlaceholderData } = useReview(reviewId)
  const review = reviewId && data?.review?.id === reviewId ? data.review : undefined
  const bodyProps = { vendor, canEditVendor, onClose: requestClose, onDone: close, onUnsavedChangesChange: setHasUnsavedChanges }

  const renderExistingReview = ({ onSeeAllFields }: TReviewOverrideProps): React.ReactNode => {
    if (!review) {
      return isPending || isPlaceholderData ? <GenericDetailsSheetSkeleton /> : <p className="p-4 text-sm text-muted-foreground">This review could not be found.</p>
    }

    return <VendorReviewSheetBody key={review.id} {...bodyProps} review={review} onSeeAllFields={onSeeAllFields} />
  }

  return (
    <>
      {reviewId ? (
        <ViewReviewSheet entityId={reviewId} onClose={requestClose} renderOverride={renderExistingReview} subject={{ kind: 'vendor', id: vendor.id }} />
      ) : (
        <Sheet open onOpenChange={(next) => (next ? undefined : requestClose())}>
          <SheetContent minWidth={600} className="flex flex-col">
            <VendorReviewSheetBody {...bodyProps} />
          </SheetContent>
        </Sheet>
      )}
      {discardDialog}
    </>
  )
}

export default VendorReviewSheet
