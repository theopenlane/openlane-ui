'use client'

import React from 'react'
import { Button } from '@theopenlane/ui/button'
import { Badge } from '@theopenlane/ui/badge'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { TruncatedCell } from '@theopenlane/ui/truncated-cell'
import { cn } from '@theopenlane/ui/lib/utils'
import { Minus, Pencil, Plus, RotateCcw, Star, Trash2 } from 'lucide-react'
import { DisabledReasonTooltip } from '@/components/shared/disabled-reason-tooltip/disabled-reason-tooltip'
import { Link } from '@/components/shared/link/link'
import { getHrefForObjectType } from '@/utils/getHrefForObjectType'
import ControlMappings from './control-mappings'
import { rowLabel, sourceLabel, type TTrustCenterControlRow } from './trust-center-control-rows'

export type TControlCardActions = {
  hasDraft: (row: TTrustCenterControlRow) => boolean
  isAdded: (row: TTrustCenterControlRow) => boolean
  onToggle: (row: TTrustCenterControlRow) => void
  onEdit: (row: TTrustCenterControlRow) => void
  onLink: (row: TTrustCenterControlRow) => void
  onDelete: (row: TDeletableRow) => void
  canEditTrustCenter: boolean
  canCreateControl: boolean
  canLinkControl: boolean
  canDeleteControl: boolean
  canOpenMappedControls: boolean
}

export type TDeletableRow = TTrustCenterControlRow & { trustCenterControlId: string }

type TTrustCenterControlCardProps = { row: TTrustCenterControlRow; actions: TControlCardActions }

const SourceLine: React.FC<TTrustCenterControlCardProps> = ({ row, actions }) => {
  if (row.source) {
    return (
      <p className="text-xs text-muted-foreground">
        {row.source.publicRepresentation ? 'Public representation of' : 'Linked to'}{' '}
        <Link href={getHrefForObjectType('controls', { id: row.source.id })} newTab>
          {sourceLabel(row.source)}
        </Link>
      </p>
    )
  }
  if (!actions.canLinkControl) return null

  return (
    <p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
      Not linked to a control yet
      <Button type="button" variant="link" className="h-auto p-0 text-xs" onClick={() => actions.onLink(row)}>
        Link to a control
      </Button>
    </p>
  )
}

const getBlockedReason = (row: TTrustCenterControlRow, { canCreateControl }: TControlCardActions): string | null => {
  if (row.trustCenterControlId) return null
  if (!canCreateControl) return 'You need permission to create and map controls to publish this one'
  return row.hasRefCodeConflict ? `Another control already uses the reference code ${row.refCode} on the trust center` : null
}

const TrustCenterControlCard: React.FC<TTrustCenterControlCardProps> = ({ row, actions }) => {
  const hasDraft = actions.hasDraft(row)
  const isAdded = actions.isAdded(row)
  const label = rowLabel(row)
  const blockedReason = getBlockedReason(row, actions)
  const ToggleIcon = hasDraft ? RotateCcw : isAdded ? Minus : Plus
  const deletableId = row.isCatalog ? undefined : row.trustCenterControlId

  return (
    <li className={cn('flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:gap-4', hasDraft && 'border-l-4 border-l-info')}>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {row.title && <p className="text-sm font-semibold">{row.title}</p>}
        <TruncatedCell lineClamp={2} portal className="text-sm text-muted-foreground">
          {row.description || 'No description provided'}
        </TruncatedCell>
        <ControlMappings mappings={row.mappings} canOpenControls={actions.canOpenMappedControls} />
        {!row.isCatalog && <SourceLine row={row} actions={actions} />}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {row.isRecommended && (
          <Badge variant="green" className="whitespace-nowrap">
            <Star size={12} className="mr-1" />
            Recommended
          </Badge>
        )}
        {actions.canEditTrustCenter && !row.isCatalog && (
          <SystemTooltip
            content="Edit"
            icon={<Button type="button" variant="secondary" size="icon-sm" icon={<Pencil size={14} />} aria-label={`Edit ${label}`} onClick={() => actions.onEdit(row)} />}
          />
        )}
        {actions.canDeleteControl && deletableId && (
          <SystemTooltip
            content="Delete"
            icon={
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                icon={<Trash2 size={14} />}
                aria-label={`Delete ${label}`}
                onClick={() => actions.onDelete({ ...row, trustCenterControlId: deletableId })}
              />
            }
          />
        )}
        {actions.canEditTrustCenter && (
          <DisabledReasonTooltip reason={blockedReason}>
            <Button
              type="button"
              variant={hasDraft || isAdded ? 'secondary' : 'primary'}
              icon={<ToggleIcon />}
              iconPosition="left"
              disabled={!!blockedReason}
              onClick={() => actions.onToggle(row)}
              descriptiveTooltipText={hasDraft ? `Undo ${isAdded ? 'adding' : 'removing'} ${label}` : undefined}
              aria-label={`${isAdded ? 'Remove' : 'Add'} ${label}`}
            >
              {hasDraft ? 'Pending' : isAdded ? 'Remove' : 'Add'}
            </Button>
          </DisabledReasonTooltip>
        )}
      </div>
    </li>
  )
}

export default TrustCenterControlCard
