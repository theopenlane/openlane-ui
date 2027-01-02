'use client'

import React, { useMemo, useState } from 'react'
import { Button } from '@theopenlane/ui/button'
import { cn } from '@theopenlane/ui/lib/utils'
import { ObjectAssociationMap } from '@/components/shared/enum-mapper/object-association-enum'
import { ObjectAssociationNodeEnum } from '@/components/shared/object-association/types/object-association-types'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import { htmlToText } from '@/lib/html/html-to-text'
import { type TRiskScoreFields } from '@/lib/risk-scoring'
import { PreferredRiskScoreBadge } from '../scoring/preferred-risk-score'
import { type TRiskReviewRisk } from './risk-review-utils'

const COLLAPSE_THRESHOLD_CHARS = 280

type TRiskReviewRiskHeaderProps = {
  risk: TRiskReviewRisk
  scores?: TRiskScoreFields
}

export const RiskReviewRiskHeader: React.FC<TRiskReviewRiskHeaderProps> = ({ risk, scores = risk }) => {
  const { convertToReadOnly } = usePlateEditor()
  const [isExpanded, setIsExpanded] = useState(false)
  const { icon: RiskIcon, color } = ObjectAssociationMap[ObjectAssociationNodeEnum.RISKS]
  const details = useMemo(() => (risk.details ? convertToReadOnly(risk.details) : null), [risk.details, convertToReadOnly])
  const isCollapsible = useMemo(() => (risk.details ? htmlToText(risk.details).length : 0) > COLLAPSE_THRESHOLD_CHARS, [risk.details])

  return (
    <div className="flex items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted-foreground/15" style={{ color: `var(${color})` }}>
        <RiskIcon size={18} aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium break-words">{risk.name}</p>
          <PreferredRiskScoreBadge risk={scores} />
        </div>
        {details && (
          <>
            <div className={cn('text-sm text-muted-foreground whitespace-pre-wrap break-words', isCollapsible && !isExpanded && 'line-clamp-3')}>{details}</div>
            {isCollapsible && (
              <Button type="button" variant="link" className="w-fit text-sm font-normal" onClick={() => setIsExpanded((expanded) => !expanded)} aria-expanded={isExpanded}>
                {isExpanded ? 'Show less' : 'Show more'}
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
