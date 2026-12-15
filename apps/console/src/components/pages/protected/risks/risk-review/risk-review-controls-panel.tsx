'use client'

import React, { useState } from 'react'
import { Panel } from '@theopenlane/ui/panel'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { type TLinkedControlRow } from '@/components/shared/linked-controls/linked-control-groups'
import { LinkedControlRef } from '@/components/shared/linked-controls/linked-control-ref'
import { LinkedControlStatus } from '@/components/shared/linked-controls/linked-control-status'
import Skeleton from '@/components/shared/skeleton/skeleton'

const COLLAPSED_ROW_COUNT = 3

type TRiskReviewControlsPanelProps = {
  rows: TLinkedControlRow[]
  totalCount: number
  isLoading?: boolean
  emptyText: string
  overflowHint: string
  errorText?: string
}

export const RiskReviewControlsPanel: React.FC<TRiskReviewControlsPanelProps> = ({ rows, totalCount, isLoading, emptyText, overflowHint, errorText }) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const hiddenCount = rows.length - COLLAPSED_ROW_COUNT
  const visibleRows = isExpanded ? rows : rows.slice(0, COLLAPSED_ROW_COUNT)

  return (
    <Panel className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-2">
        <p className="text-lg font-medium">Mitigating Controls</p>
        <Badge variant="secondary">{totalCount}</Badge>
      </div>

      {isLoading ? (
        <Skeleton height={96} className="w-full rounded-md" />
      ) : errorText ? (
        <p className="text-sm text-destructive">{errorText}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {visibleRows.map((row) => (
            <li key={row.id} className="flex items-center gap-3 px-3 py-2 text-sm">
              <LinkedControlRef row={row} />
              <span className="min-w-0 flex-1 truncate">{row.title}</span>
              <LinkedControlStatus status={row.status} />
            </li>
          ))}
          {hiddenCount > 0 && (
            <li className="px-3 py-2">
              <Button type="button" variant="link" className="text-sm font-normal" onClick={() => setIsExpanded((expanded) => !expanded)}>
                {isExpanded ? 'Show less' : `Show ${hiddenCount} more`}
              </Button>
            </li>
          )}
        </ul>
      )}

      {totalCount > rows.length && (
        <p className="text-xs text-muted-foreground">
          Showing {rows.length} of {totalCount}. {overflowHint}
        </p>
      )}
    </Panel>
  )
}
