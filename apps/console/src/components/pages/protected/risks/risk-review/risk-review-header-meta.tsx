'use client'

import React, { useState } from 'react'
import { Check } from 'lucide-react'
import { Badge } from '@theopenlane/ui/badge'
import { ChipSelect } from '@/components/shared/chip-select/chip-select'
import { ReviewReviewStatus } from '@repo/codegen/src/schema'
import { ReviewStatusIconMapper } from '@/components/shared/enum-mapper/review-enum'
import { enumValuesToOptions, getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { type ReviewDetailNode } from '@/lib/graphql-hooks/review'
import { reviewedByDisplayName } from '@/components/pages/protected/reviews/review-responsibility'
import { ReviewApprovedTooltip } from '@/components/pages/protected/reviews/common/review-approved-tooltip'

const REVIEW_STATUSES = Object.values(ReviewReviewStatus)
const STATUS_OPTIONS = enumValuesToOptions(REVIEW_STATUSES)

type TRiskReviewHeaderMetaProps = {
  review: ReviewDetailNode
  canEdit: boolean
  onStatusChange: (status: ReviewReviewStatus) => Promise<boolean>
}

export const RiskReviewHeaderMeta: React.FC<TRiskReviewHeaderMetaProps> = ({ review, canEdit, onStatusChange }) => {
  const reviewedBy = reviewedByDisplayName(review)
  const [pendingStatus, setPendingStatus] = useState<ReviewReviewStatus | null>(null)

  const changeStatus = async (value: ReviewReviewStatus) => {
    if (pendingStatus) return
    setPendingStatus(value)
    await onStatusChange(value)
    setPendingStatus(null)
  }

  const status = pendingStatus ?? review.status
  const statusLabel = status ? getEnumLabel(status) : 'No status'
  const statusContent = (
    <>
      {status && ReviewStatusIconMapper[status]}
      {statusLabel}
    </>
  )

  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
      {canEdit ? (
        <ChipSelect label={`Review status: ${statusLabel}. Change status`} value={status} options={STATUS_OPTIONS} onChange={changeStatus} variant="outline" disabled={!!pendingStatus}>
          {statusContent}
        </ChipSelect>
      ) : (
        <Badge variant="outline" className="gap-1">
          {statusContent}
        </Badge>
      )}
      {review.approved && (
        <ReviewApprovedTooltip approvedAt={review.approvedAt}>
          <Badge variant="green" className="gap-1">
            <Check size={12} aria-hidden />
            Approved
          </Badge>
        </ReviewApprovedTooltip>
      )}
      {reviewedBy && <span>Reviewed by {reviewedBy}</span>}
    </div>
  )
}
