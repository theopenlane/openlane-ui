import React from 'react'
import { Link } from '@/components/shared/link/link'
import { type ColumnDef } from '@theopenlane/ui/table-types'
import { Button } from '@theopenlane/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@theopenlane/ui/tooltip'
import { Play, ArrowRight, Eye, MessageSquare } from 'lucide-react'
import { TruncatedCell } from '@theopenlane/ui/data-table'
import { DateCell } from '@/components/shared/crud-base/columns/date-cell'
import { UserCell } from '@/components/shared/crud-base/columns/user-cell'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { ReviewReviewStatus } from '@repo/codegen/src/schema'
import {
  type AuditorDashboardControlNode,
  type AuditorDashboardEvidenceItem,
  type AuditorDashboardIncludeVar,
  type AuditorDashboardPolicyItem,
  type AuditorDashboardRelatedControl,
} from '@/lib/graphql-hooks/control'
import { OverflowBadgesCell } from '@/components/shared/crud-base/columns/overflow-badges-cell'
import { resolveColumnId } from '@/components/shared/crud-base/columns/resolve-column-id'
import { type ControlReviewSummary } from '../utils/control-status'
import { EvidenceStatusCell } from './evidence-status-cell'
import { MappedControlsCell } from './mapped-controls-cell'

export type AuditorDashboardControlRow = NonNullable<AuditorDashboardControlNode> & {
  evidenceItems: AuditorDashboardEvidenceItem[]
  linkedPolicies: AuditorDashboardPolicyItem[]
  mappedControls: AuditorDashboardRelatedControl[]
  review: ControlReviewSummary | null
  lastReviewed: string | null
}

export type TOpenControlReview = { reviewId: string; controlId: string }

type GetColumnsArgs = {
  canCreateReview: boolean
  onStartReview: (controlId: string) => void
  onOpenReview: (review: TOpenControlReview) => void
  onRequestInfo: (control: { id: string; refCode: string }) => void
}

export const getAuditorDashboardColumns = ({ canCreateReview, onStartReview, onOpenReview, onRequestInfo }: GetColumnsArgs): ColumnDef<AuditorDashboardControlRow>[] => {
  return [
    {
      accessorKey: 'refCode',
      header: 'Control',
      size: 220,
      enableHiding: false,
      cell: ({ row }) => (
        <div className="flex flex-col">
          <Link href={`/controls/${row.original.id}`} newTab className="w-fit" onClick={(event) => event.stopPropagation()}>
            {row.original.refCode}
          </Link>
          {row.original.title && <TruncatedCell className="text-muted-foreground text-xs">{row.original.title}</TruncatedCell>}
        </div>
      ),
    },
    {
      id: 'evidenceStatus',
      header: 'Evidence Status',
      size: 170,
      cell: ({ row }) => <EvidenceStatusCell items={row.original.evidenceItems} />,
    },
    {
      id: 'reviewStatus',
      header: 'Review Status',
      size: 140,
      cell: ({ row }) => {
        const status = row.original.review?.status
        if (!status) {
          return <span className="text-muted-foreground">Not Started</span>
        }
        return <span>{getEnumLabel(status)}</span>
      },
    },
    {
      id: 'owner',
      header: 'Control Owner',
      size: 180,
      meta: {
        exportPrefix: 'controlOwner.name',
      },
      cell: ({ row }) => <UserCell user={row.original.controlOwner ?? undefined} fallback="—" />,
    },
    {
      id: 'linkedPolicies',
      header: 'Linked Policies',
      size: 220,
      meta: {
        exportPrefix: 'internalPolicies.name',
      },
      cell: ({ row }) => <OverflowBadgesCell values={row.original.linkedPolicies.map((policy) => policy.name)} />,
    },
    {
      id: 'mappedControls',
      header: 'Mapped Controls',
      size: 240,
      meta: {
        gqlInclude: ['includeRelatedControls'] satisfies AuditorDashboardIncludeVar[],
        exportPrefix: 'relatedControls.refCode',
      },
      cell: ({ row }) => <MappedControlsCell items={row.original.mappedControls} />,
    },
    {
      id: 'lastReviewed',
      header: 'Last Reviewed',
      size: 130,
      cell: ({ row }) => {
        const lastReviewed = row.original.lastReviewed
        return lastReviewed ? <DateCell value={lastReviewed} variant="timesince" /> : <span className="text-muted-foreground">—</span>
      },
    },
    {
      id: 'actions',
      header: '',
      size: 150,
      maxSize: 150,
      minSize: 150,
      enableHiding: false,
      cell: ({ row }) => {
        const { review } = row.original

        return (
          <div role="presentation" className="flex items-center justify-end gap-1.5" onClick={(event) => event.stopPropagation()}>
            {!review ? (
              canCreateReview && (
                <Button variant="primary" className="h-8 px-2!" icon={<Play size={14} />} iconPosition="left" onClick={() => onStartReview(row.original.id)}>
                  Start
                </Button>
              )
            ) : review.status === ReviewReviewStatus.COMPLETED ? (
              <Button variant="secondary" className="h-8 px-2!" icon={<Eye size={14} />} iconPosition="left" onClick={() => onOpenReview({ reviewId: review.id, controlId: row.original.id })}>
                View
              </Button>
            ) : (
              <Button variant="primary" className="h-8 px-2!" icon={<ArrowRight size={14} />} iconPosition="left" onClick={() => onOpenReview({ reviewId: review.id, controlId: row.original.id })}>
                Continue
              </Button>
            )}
            <TooltipProvider delayDuration={200}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" className="h-8 w-8 p-0!" aria-label="Request info" onClick={() => onRequestInfo({ id: row.original.id, refCode: row.original.refCode })}>
                    <MessageSquare size={14} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">Request info</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        )
      },
    },
  ]
}

export const getAuditorDashboardMappedColumns = (columns: ColumnDef<AuditorDashboardControlRow>[]): { accessorKey: string; header: string }[] =>
  columns.flatMap((column) => {
    const id = resolveColumnId(column)
    if (!id || column.enableHiding === false || typeof column.header !== 'string' || column.header === '') {
      return []
    }
    return [{ accessorKey: id, header: column.header }]
  })
