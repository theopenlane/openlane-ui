import { defineFilterFields } from '@/types'
import React from 'react'
import { type ColumnDef, type VisibilityState } from '@theopenlane/ui/table-types'
import { Badge } from '@theopenlane/ui/badge'
import { type ReviewsNodeNonNull } from '@/lib/graphql-hooks/review'
import { Check } from 'lucide-react'
import { formatDate } from '@/utils/date'
import { type AuthorMaps } from '@/lib/authors'
import { ReviewTitleCell } from './review-title-cell'
import { ReviewApprovedTooltip } from './review-approved-tooltip'
import { DateCell } from '@/components/shared/crud-base/columns/date-cell'
import { ResponsibilityCell } from '@/components/shared/crud-base/columns/responsibility-cell'
import { TagsCell } from '@/components/shared/crud-base/columns/tags-cell'
import { getMappedColumns } from '@/components/shared/crud-base/columns/get-mapped-columns'
import { FilterIcons } from '@/components/shared/enum-mapper/filter-icons'
import { enumToOptions, getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { ReviewStatusIconLabel } from '@/components/shared/enum-mapper/review-enum'
import { getReviewedBySource } from '@/components/pages/protected/reviews/review-responsibility'
import { TruncatedCell } from '@theopenlane/ui/data-table'
import { EntityVendorTier, ReviewReviewStatus, type ReviewWhereInput } from '@repo/codegen/src/schema'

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

export const RISK_REVIEW_DEFAULT_VISIBILITY: VisibilityState = {
  ...DEFAULT_VISIBILITY,
  reviewClassificationName: false,
  summary: false,
}

export const REVIEW_FILTER_FIELDS = defineFilterFields<ReviewWhereInput>()([
  { key: 'reviewClassificationNameContainsFold', label: 'Risk Tier', type: 'text', icon: FilterIcons.Tier },
  { key: 'reviewKindNameContainsFold', label: 'Category', type: 'text', icon: FilterIcons.Category },
  { key: 'sourceContainsFold', label: 'Source', type: 'text', icon: FilterIcons.Source },
])

export type TReviewHistoryVariant = 'vendor' | 'risk'

const COLUMN_LABELS: Record<TReviewHistoryVariant, { reviewedBy: string; reviewedAt: string; classification: string }> = {
  vendor: { reviewedBy: 'Reviewer', reviewedAt: 'Date', classification: 'Risk Tier' },
  risk: { reviewedBy: 'Reviewed By', reviewedAt: 'Reviewed At', classification: 'Classification' },
}

export const RISK_REVIEW_FILTER_FIELDS = REVIEW_FILTER_FIELDS.map((field) => (field.key === 'reviewClassificationNameContainsFold' ? { ...field, label: COLUMN_LABELS.risk.classification } : field))

export const reviewerSearchWhere = (term: string): ReviewWhereInput[] => [
  { reviewedByContainsFold: term },
  { hasReviewedByUserWith: [{ displayNameContainsFold: term }] },
  { hasReviewedByGroupWith: [{ displayNameContainsFold: term }] },
  { hasReviewedByIdentityHolderWith: [{ fullNameContainsFold: term }] },
]

const EMPTY_CELL = <span className="text-sm">—</span>

const ApprovedCell: React.FC<{ review: ReviewsNodeNonNull }> = ({ review }) =>
  review.approved ? (
    <ReviewApprovedTooltip approvedAt={review.approvedAt}>
      <span className="inline-flex">
        <Check size={16} className="text-success" aria-hidden />
        <span className="sr-only">Approved</span>
      </span>
    </ReviewApprovedTooltip>
  ) : (
    EMPTY_CELL
  )

export const getReviewHistoryColumns = (authorMaps: AuthorMaps, variant: TReviewHistoryVariant): ColumnDef<ReviewsNodeNonNull>[] => [
  {
    accessorKey: 'title',
    header: 'Title',
    size: 220,
    cell: ({ row }) => <ReviewTitleCell review={row.original} authorMaps={authorMaps} />,
  },
  {
    accessorKey: 'status',
    header: 'Status',
    size: 130,
    cell: ({ row }) => <ReviewStatusIconLabel status={row.original.status} />,
  },
  {
    accessorKey: 'approved',
    header: 'Approved',
    size: 100,
    cell: ({ row }) => <ApprovedCell review={row.original} />,
  },
  {
    accessorKey: 'reviewedBy',
    header: COLUMN_LABELS[variant].reviewedBy,
    size: 200,
    cell: ({ row: { original: review } }) => <ResponsibilityCell userMap={authorMaps.userMap ?? {}} {...getReviewedBySource(review)} />,
  },
  {
    accessorKey: 'reviewedAt',
    header: COLUMN_LABELS[variant].reviewedAt,
    size: 150,
    cell: ({ row: { original: review } }) => (review.status === ReviewReviewStatus.COMPLETED && review.reviewedAt ? formatDate(review.reviewedAt) : EMPTY_CELL),
  },
  {
    accessorKey: 'reviewClassificationName',
    header: COLUMN_LABELS[variant].classification,
    size: 150,
    cell: ({ row }) => (row.original.reviewClassificationName ? <TierBadge tier={row.original.reviewClassificationName} /> : EMPTY_CELL),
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

export const mappedReviewColumns = getMappedColumns(getReviewHistoryColumns({}, 'vendor'))

export const mappedRiskReviewColumns = getMappedColumns(getReviewHistoryColumns({}, 'risk'))
