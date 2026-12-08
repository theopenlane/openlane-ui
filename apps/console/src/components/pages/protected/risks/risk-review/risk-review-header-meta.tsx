'use client'

import React, { useState } from 'react'
import { Check } from 'lucide-react'
import { Badge } from '@repo/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select'
import { ReviewReviewStatus } from '@repo/codegen/src/schema'
import { ReviewStatusIconLabel } from '@/components/shared/enum-mapper/review-enum'
import { isOneOf } from '@/utils/type-guards'
import { enumValuesToOptions } from '@/components/shared/enum-mapper/common-enum'
import { type ReviewDetailNode } from '@/lib/graphql-hooks/review'
import { reviewedByDisplayName } from '@/components/pages/protected/reviews/review-responsibility'
import { ReviewApprovedTooltip } from '@/components/pages/protected/reviews/common/review-approved-tooltip'

const REVIEW_STATUSES = Object.values(ReviewReviewStatus)
const STATUS_OPTIONS = enumValuesToOptions(REVIEW_STATUSES)
const isReviewStatus = isOneOf(REVIEW_STATUSES)

type TRiskReviewHeaderMetaProps = {
  review: ReviewDetailNode
  canEdit: boolean
  onStatusChange: (status: ReviewReviewStatus) => Promise<boolean>
}

export const RiskReviewHeaderMeta: React.FC<TRiskReviewHeaderMetaProps> = ({ review, canEdit, onStatusChange }) => {
  const reviewedBy = reviewedByDisplayName(review)
  const [pendingStatus, setPendingStatus] = useState<ReviewReviewStatus | null>(null)

  const changeStatus = async (value: string) => {
    if (!isReviewStatus(value) || pendingStatus) return
    setPendingStatus(value)
    await onStatusChange(value)
    setPendingStatus(null)
  }

  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
      <Select value={pendingStatus ?? review.status ?? ''} onValueChange={changeStatus} disabled={!canEdit || !!pendingStatus}>
        <SelectTrigger className="h-8 w-fit min-w-36" aria-label="Review status">
          <SelectValue placeholder="Set status" />
        </SelectTrigger>
        <SelectContent>
          {STATUS_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              <ReviewStatusIconLabel status={option.value} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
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
