import React from 'react'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { formatDateTimeWithZone } from '@/utils/date'

type TReviewApprovedTooltipProps = {
  approvedAt?: string | null
  children: React.ReactNode
}

export const ReviewApprovedTooltip: React.FC<TReviewApprovedTooltipProps> = ({ approvedAt, children }) => (
  <SystemTooltip icon={children} content={approvedAt ? `Approved ${formatDateTimeWithZone(approvedAt)}` : 'Approved'} portal />
)
