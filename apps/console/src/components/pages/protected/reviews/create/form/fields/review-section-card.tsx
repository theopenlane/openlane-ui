import React from 'react'
import { Card, CardTitle } from '@theopenlane/ui/cardpanel'
import CountBadge from '@/components/shared/count-badge/count-badge'

type TReviewSectionCardProps = {
  title: string
  count?: number
  action?: React.ReactNode
  children: React.ReactNode
}

const ReviewSectionCard: React.FC<TReviewSectionCardProps> = ({ title, count, action, children }) => (
  <Card className="flex flex-col gap-3 p-4">
    <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <CardTitle as="h3" className="p-0">
          {title}
        </CardTitle>
        {count !== undefined && <CountBadge count={count} />}
      </div>
      {action}
    </div>
    {children}
  </Card>
)

export default ReviewSectionCard
