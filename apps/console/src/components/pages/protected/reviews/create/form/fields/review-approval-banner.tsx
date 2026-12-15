'use client'

import React, { useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { ReviewReviewStatus, type ReviewQuery, type UpdateReviewInput } from '@repo/codegen/src/schema'
import { Callout } from '@/components/shared/callout/callout'
import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { type ReviewFormData } from '../../../hooks/use-form-schema'

type TApprovalAction = 'requestChanges' | 'approve'

type TReviewApprovalBannerProps = {
  review: NonNullable<ReviewQuery['review']>
  handleUpdateField: (input: UpdateReviewInput, options?: TPersistOptions) => Promise<void>
}

const ReviewApprovalBanner: React.FC<TReviewApprovalBannerProps> = ({ review, handleUpdateField }) => {
  const persistField = usePersistFormField<ReviewFormData>()
  const [pendingAction, setPendingAction] = useState<TApprovalAction | null>(null)
  const inFlightRef = useRef(false)

  const run = async (action: TApprovalAction) => {
    if (inFlightRef.current) return
    inFlightRef.current = true
    setPendingAction(action)
    try {
      if (action === 'approve') {
        const approvedAt = new Date().toISOString()
        await persistField('approved', true, (options) => handleUpdateField({ approved: true, approvedAt }, options))
      } else {
        await persistField('status', ReviewReviewStatus.IN_PROGRESS, (options) => handleUpdateField({ status: ReviewReviewStatus.IN_PROGRESS }, options))
      }
    } finally {
      inFlightRef.current = false
      setPendingAction(null)
    }
  }

  if (review.status !== ReviewReviewStatus.COMPLETED || review.approved) return null

  return (
    <Callout
      variant="warning"
      compact
      action={
        <>
          <Button type="button" variant="secondary" onClick={() => run('requestChanges')} loading={pendingAction === 'requestChanges'} disabled={pendingAction !== null}>
            Request Changes
          </Button>
          <Button type="button" variant="approve" icon={<Check size={16} />} iconPosition="left" onClick={() => run('approve')} loading={pendingAction === 'approve'} disabled={pendingAction !== null}>
            Approve
          </Button>
        </>
      }
    >
      This review is complete and waiting for approval.
    </Callout>
  )
}

export default ReviewApprovalBanner
