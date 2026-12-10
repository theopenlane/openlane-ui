import type { AuthorUser } from '@/lib/authors'
import { defineFilterFields } from '@/types'
import React from 'react'
import { type ColumnDef, type VisibilityState } from '@repo/ui/table-types'
import { Badge } from '@repo/ui/badge'
import { type ReviewsNodeNonNull } from '@/lib/graphql-hooks/review'
import { formatDate } from '@/utils/date'
import { DateCell } from '@/components/shared/crud-base/columns/date-cell'
import { ResponsibilityCell } from '@/components/shared/crud-base/columns/responsibility-cell'
import { TagsCell } from '@/components/shared/crud-base/columns/tags-cell'
import { getMappedColumns } from '@/components/shared/crud-base/columns/get-mapped-columns'
import { FilterIcons } from '@/components/shared/enum-mapper/filter-icons'
import { enumToOptions, getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { ReviewStatusIconLabel } from '@/components/shared/enum-mapper/review-enum'
import { getReviewedBySource } from '@/components/pages/protected/reviews/review-responsibility'
import { TruncatedCell } from '@repo/ui/data-table'
import { EntityVendorTier, type ReviewReviewStatus, type ReviewWhereInput } from '@repo/codegen/src/schema'

const TIER_COLORS: Record<string, string> = {
  critical: 'bg-rose-500/16 text-rose-400 border-rose-500/24',
  high: 'bg-red-500/16 text-red-400 border-red-500/24',
  medium: 'bg-orange-500/16 text-orange-400 border-orange-500/24',
  standard: 'bg-blue-500/16 text-blue-400 border-blue-500/24',
  low: 'bg-green-500/16 text-green-400 border-green-500/24',
}

export const TIER_OPTIONS = enumToOptions(EntityVendorTier)

const isVendorTier = (tier: string): boolean => (Object.values(EntityVendorTier) as string[]).includes(tier.toUpperCase())

export const TierBadge: React.FC<{ tier: string }> = ({ tier }) => {
  const colorClass = TIER_COLORS[tier.toLowerCase()] ?? ''
  return <Badge className={colorClass}>{isVendorTier(tier) ? getEnumLabel(tier) : tier}</Badge>
}

export const isHighRiskTier = (tier?: string | null) => {
  const t = tier?.toLowerCase()
  return t === 'high' || t === 'critical'
}

export const DEFAULT_VISIBILITY: VisibilityState = {
  reviewKindName: false,
  source: false,
  tags: false,
  createdAt: false,
  updatedAt: false,
}

export const REVIEW_FILTER_FIELDS = defineFilterFields<ReviewWhereInput>()([
  { key: 'reviewClassificationNameContainsFold', label: 'Risk Tier', type: 'text', icon: FilterIcons.Tier },
  { key: 'reviewKindNameContainsFold', label: 'Category', type: 'text', icon: FilterIcons.Category },
  { key: 'sourceContainsFold', label: 'Source', type: 'text', icon: FilterIcons.Source },
])

export const reviewerSearchWhere = (term: string): ReviewWhereInput[] => [
  { reviewedByContainsFold: term },
  { hasReviewedByUserWith: [{ displayNameContainsFold: term }] },
  { hasReviewedByGroupWith: [{ displayNameContainsFold: term }] },
  { hasReviewedByIdentityHolderWith: [{ fullNameContainsFold: term }] },
]

export const getReviewHistoryColumns = (userMap: Record<string, AuthorUser>): ColumnDef<ReviewsNodeNonNull>[] => [
  {
    accessorKey: 'title',
    header: 'Title',
    size: 200,
    cell: ({ row }) => <span className="block truncate">{row.original.title ?? '—'}</span>,
  },
  {
    accessorKey: 'reviewedBy',
    header: 'Reviewer',
    size: 200,
    cell: ({ row: { original: review } }) => <ResponsibilityCell userMap={userMap} {...getReviewedBySource(review)} />,
  },
  {
    accessorKey: 'reviewedAt',
    header: 'Date',
    size: 150,
    cell: ({ row }) => (row.original.reviewedAt ? formatDate(row.original.reviewedAt) : <span className="text-sm">—</span>),
  },
  {
    accessorKey: 'reviewClassificationName',
    header: 'Risk Tier',
    size: 150,
    cell: ({ row }) => (row.original.reviewClassificationName ? <TierBadge tier={row.original.reviewClassificationName} /> : <span className="text-sm">—</span>),
  },
  {
    accessorKey: 'summary',
    header: 'Notes',
    size: 300,
    cell: ({ row }) => <TruncatedCell>{row.original.summary ?? '—'}</TruncatedCell>,
  },
  {
    accessorKey: 'reviewKindName',
    header: 'Category',
    size: 150,
    cell: ({ row }) => <span className="block truncate">{row.original.reviewKindName ?? '—'}</span>,
  },
  {
    accessorKey: 'source',
    header: 'Source',
    size: 150,
    cell: ({ row }) => <span className="block truncate">{row.original.source ?? '—'}</span>,
  },
  {
    accessorKey: 'status',
    header: 'Status',
    size: 130,
    cell: ({ row }) => <ReviewStatusIconLabel status={row.original.status as ReviewReviewStatus | null} />,
  },
  {
    accessorKey: 'tags',
    header: 'Tags',
    size: 180,
    cell: ({ row }) => <TagsCell tags={row.original.tags} />,
  },
  {
    accessorKey: 'createdAt',
    header: 'Created',
    size: 130,
    cell: ({ cell }) => <DateCell value={cell.getValue() as string} />,
  },
  {
    accessorKey: 'updatedAt',
    header: 'Updated',
    size: 130,
    cell: ({ cell }) => <DateCell value={cell.getValue() as string} variant="timesince" />,
  },
]

export const mappedReviewColumns = getMappedColumns(getReviewHistoryColumns({}))
