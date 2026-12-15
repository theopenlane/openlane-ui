'use client'

import React, { useState } from 'react'
import { Plus, ListChecks } from 'lucide-react'
import { Panel } from '@theopenlane/ui/panel'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { type TaskTaskStatus } from '@repo/codegen/src/schema'
import ObjectSheetLink from '@/components/shared/object-sheet-link/object-sheet-link'
import { ObjectAssociationNodeEnum } from '@/components/shared/object-association/types/object-association-types'
import { TaskStatusIconMapper } from '@/components/shared/enum-mapper/task-enum'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { useOpenObjectSheet } from '@/providers/sheet-navigation-provider'
import { formatDate } from '@/utils/date'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { FollowUpForm } from './follow-up-form'

export type TFollowUpDraft = {
  title: string
  details?: string
  assigneeID?: string
  assigneeName?: string
  due?: Date
}

export type TFollowUpRow = {
  key: string
  taskId?: string
  title: string
  assigneeName?: string | null
  due?: string | null
  status?: TaskTaskStatus | null
}

type TRiskReviewFollowUpsPanelProps = {
  rows: TFollowUpRow[]
  totalCount: number
  isLoading?: boolean
  canAdd: boolean
  onAdd: (draft: TFollowUpDraft) => Promise<boolean>
}

export const RiskReviewFollowUpsPanel: React.FC<TRiskReviewFollowUpsPanelProps> = ({ rows, totalCount, isLoading, canAdd, onAdd }) => {
  const [isAdding, setIsAdding] = useState(false)
  const openObjectSheet = useOpenObjectSheet()

  const handleAdd = async (draft: TFollowUpDraft) => {
    const didAdd = await onAdd(draft)
    if (didAdd) setIsAdding(false)
    return didAdd
  }

  return (
    <Panel className="@container flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="text-lg font-medium">Follow-ups</p>
          <Badge variant="secondary">{totalCount}</Badge>
        </div>
        {canAdd && !isAdding && (
          <Button type="button" variant="secondary" icon={<Plus size={16} />} iconPosition="left" onClick={() => setIsAdding(true)}>
            Add a Task
          </Button>
        )}
      </div>

      {isAdding && <FollowUpForm onCancel={() => setIsAdding(false)} onAdd={handleAdd} />}

      {isLoading ? (
        <Skeleton height={64} className="w-full rounded-md" />
      ) : rows.length === 0 ? (
        !isAdding && <p className="text-sm text-muted-foreground">No follow-up tasks yet.</p>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {rows.map((row) => {
            const meta = [row.assigneeName, row.due ? `Due ${formatDate(row.due)}` : null].filter(Boolean).join(' · ')
            return (
              <li key={row.key} className="flex items-center gap-3 px-3 py-2 text-sm">
                <ListChecks size={16} className="shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1 truncate">
                  {row.taskId ? <ObjectSheetLink id={row.taskId} kind={ObjectAssociationNodeEnum.TASK} label={row.title} onOpenSheet={openObjectSheet} /> : row.title}
                </span>
                {meta && <span className="shrink-0 text-xs text-muted-foreground">{meta}</span>}
                {row.status && (
                  <span className="flex shrink-0 items-center gap-1.5">
                    {TaskStatusIconMapper[row.status] ?? null}
                    {getEnumLabel(row.status)}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {totalCount > rows.length && (
        <p className="text-xs text-muted-foreground">
          Showing {rows.length} of {totalCount} follow-up tasks.
        </p>
      )}
    </Panel>
  )
}
