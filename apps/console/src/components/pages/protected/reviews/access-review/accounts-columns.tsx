import React from 'react'
import { StickyNote, TriangleAlert } from 'lucide-react'
import { type ColumnDef } from '@theopenlane/ui/table-types'
import { Button } from '@theopenlane/ui/button'
import { TruncatedCell } from '@theopenlane/ui/data-table'
import { cn } from '@theopenlane/ui/lib/utils'
import { BooleanCell } from '@/components/shared/crud-base/columns/boolean-cell'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'
import { UserStatusLabel } from '@/components/shared/enum-mapper/user-status-enum'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { ObjectAssociationNodeEnum } from '@/components/shared/object-association/types/object-association-types'
import ObjectSheetLink from '@/components/shared/object-sheet-link/object-sheet-link'
import { useOpenObjectSheet } from '@/providers/sheet-navigation-provider'
import { formatGroups, isActiveAccount, type TAccessReviewRow } from './access-review-accounts'
import { ACCESS_DECISIONS, type TAccessDecision } from './access-review-decisions'
import { DECISION_META, DecisionLabel } from './access-decision-meta'

const AccountCell: React.FC<{ row: TAccessReviewRow }> = ({ row: { name, email } }) => (
  <div className="min-w-0">
    <TruncatedCell portal>{name}</TruncatedCell>
    {email && email !== name && <p className="truncate text-xs text-muted-foreground">{email}</p>}
  </div>
)

const PersonnelCell: React.FC<{ row: TAccessReviewRow; withPersonnel: boolean }> = ({ row: { personnel, flags }, withPersonnel }) => {
  const openObjectSheet = useOpenObjectSheet()
  const detail = personnel && [personnel.title, getEnumLabel(personnel.status)].filter(Boolean).join(' · ')

  return (
    <div className="min-w-0">
      {personnel ? (
        <ObjectSheetLink id={personnel.id} kind={ObjectAssociationNodeEnum.IDENTITY_HOLDER} label={personnel.fullName} onOpenSheet={openObjectSheet} />
      ) : (
        withPersonnel && <p className="truncate text-muted-foreground">No personnel match</p>
      )}
      {flags.length > 0 ? (
        <div className="flex items-center gap-1 truncate text-xs text-warning-text">
          <TriangleAlert size={12} className="shrink-0 text-warning" aria-hidden />
          <TruncatedCell className="min-w-0" portal>
            {flags.join(', ')}
          </TruncatedCell>
        </div>
      ) : (
        detail && <p className="truncate text-xs text-muted-foreground">{detail}</p>
      )}
    </div>
  )
}

type TDecisionHandlers = {
  onDecide: (row: TAccessReviewRow, decision: TAccessDecision) => void
  onToggleNotes: (row: TAccessReviewRow) => void
}

const DecisionCell: React.FC<{ row: TAccessReviewRow } & TDecisionHandlers> = ({ row, onDecide, onToggleNotes }) => {
  const selected = row.decision?.decision
  const notes = row.decision?.notes

  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={`Decision for ${row.name}`}>
      {ACCESS_DECISIONS.map((decision) => {
        const { label, icon: Icon, selectedClassName } = DECISION_META[decision]
        const isSelected = selected === decision
        return (
          <Button
            key={decision}
            type="button"
            variant="outline"
            aria-pressed={isSelected}
            icon={<Icon size={14} />}
            iconPosition="left"
            className={cn('h-7 gap-1 px-2 text-xs', isSelected && selectedClassName)}
            onClick={() => onDecide(row, decision)}
          >
            {label}
          </Button>
        )
      })}
      {selected && (
        <Button
          type="button"
          variant="transparent"
          size="icon-sm"
          icon={<StickyNote size={16} className={notes ? 'text-primary' : 'text-muted-foreground'} />}
          descriptiveTooltipText={notes ? `Edit note for ${row.name}: ${notes}` : `Add a note for ${row.name}`}
          onClick={() => onToggleNotes(row)}
        />
      )}
    </div>
  )
}

const ReadOnlyDecision: React.FC<{ row: TAccessReviewRow }> = ({ row: { decision } }) => (decision ? <DecisionLabel decision={decision.decision} /> : <EmptyValue />)

const ACTIVE_COLUMN: ColumnDef<TAccessReviewRow> = {
  accessorKey: 'active',
  header: 'Active',
  size: 80,
  minSize: 70,
  cell: ({ row }) => <BooleanCell value={isActiveAccount(row.original)} />,
}

export const buildAccountColumns = (handlers: TDecisionHandlers | null, withPersonnel: boolean): ColumnDef<TAccessReviewRow>[] => [
  { accessorKey: 'name', header: 'Account', size: 240, minSize: 180, cell: ({ row }) => <AccountCell row={row.original} /> },
  { accessorKey: 'personnel', header: withPersonnel ? 'Personnel' : 'Flags', size: 240, minSize: 180, cell: ({ row }) => <PersonnelCell row={row.original} withPersonnel={withPersonnel} /> },
  {
    accessorKey: 'groups',
    header: 'Groups',
    size: 180,
    minSize: 120,
    cell: ({ row }) => (row.original.groups.length > 0 ? <TruncatedCell portal>{formatGroups(row.original)}</TruncatedCell> : <EmptyValue />),
  },
  {
    accessorKey: 'type',
    header: 'Type',
    size: 90,
    minSize: 80,
    cell: ({ row }) => getEnumLabel(row.original.account.accountType ?? undefined) || <EmptyValue />,
  },
  {
    accessorKey: 'status',
    header: 'Status',
    size: 130,
    minSize: 110,
    cell: ({ row }) => <UserStatusLabel status={row.original.account.status} />,
  },
  ...(withPersonnel ? [ACTIVE_COLUMN] : []),
  {
    accessorKey: 'decision',
    header: 'Decision',
    size: 330,
    minSize: 330,
    cell: ({ row }) => (handlers ? <DecisionCell row={row.original} {...handlers} /> : <ReadOnlyDecision row={row.original} />),
  },
]
