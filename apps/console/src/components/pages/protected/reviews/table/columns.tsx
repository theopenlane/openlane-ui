import { type ColumnDef } from '@theopenlane/ui/table-types'
import { type ReviewsNodeNonNull } from '@/lib/graphql-hooks/review'
import { type ColumnOptions } from '@/components/shared/crud-base/page'
import { createSelectColumn } from '@/components/shared/crud-base/columns/select-column'
import { AuthorCell } from '@/components/shared/user-display/author-cell'
import { TagsCell } from '@/components/shared/crud-base/columns/tags-cell'
import { BooleanCell } from '@/components/shared/crud-base/columns/boolean-cell'
import { DateCell } from '@/components/shared/crud-base/columns/date-cell'
import { CustomEnumChipCell } from '@/components/shared/crud-base/columns/custom-enum-chip-cell'
import { ResponsibilityCell } from '@/components/shared/crud-base/columns/responsibility-cell'
import { REVIEW_CLASSIFICATION_ENUM, REVIEW_KIND_ENUM } from '@/lib/graphql-hooks/custom-type-enum'
import { getReviewedBySource } from '../review-responsibility'
import { RelatedControlsCell } from '@/components/shared/crud-base/columns/related-controls-cell'
import { ReviewStatusIconLabel } from '@/components/shared/enum-mapper/review-enum'
import { TruncatedCell } from '@theopenlane/ui/data-table'
import { type ReviewReviewStatus } from '@repo/codegen/src/schema'

export const getColumns = ({ userMap, tokenMap, selectedItems, setSelectedItems }: ColumnOptions): ColumnDef<ReviewsNodeNonNull>[] => {
  return [
    createSelectColumn<ReviewsNodeNonNull>(selectedItems, setSelectedItems),
    { accessorKey: 'id', header: 'ID', size: 120, cell: ({ row }) => <div className="text-muted-foreground">{row.original.id}</div> },
    { accessorKey: 'title', header: 'Title', size: 200, cell: ({ cell }) => cell.getValue() || '' },
    { accessorKey: 'status', header: 'Status', size: 130, cell: ({ cell }) => <ReviewStatusIconLabel status={cell.getValue() as ReviewReviewStatus | null} /> },
    { accessorKey: 'reviewKindName', header: 'Category', size: 130, cell: ({ row }) => <CustomEnumChipCell value={row.original.reviewKindName} {...REVIEW_KIND_ENUM} /> },
    {
      accessorKey: 'reviewClassificationName',
      header: 'Classification',
      size: 140,
      cell: ({ row }) => <CustomEnumChipCell value={row.original.reviewClassificationName} {...REVIEW_CLASSIFICATION_ENUM} />,
    },
    { accessorKey: 'source', header: 'Source', size: 120 },
    {
      accessorKey: 'internalOwner',
      header: 'Owner',
      size: 160,
      cell: ({ row }) => (
        <ResponsibilityCell
          userMap={userMap}
          user={row.original.internalOwnerUser}
          group={row.original.internalOwnerGroup}
          personnel={row.original.internalOwnerIdentityHolder}
          stringValue={row.original.internalOwner}
        />
      ),
    },
    {
      accessorKey: 'reviewedBy',
      header: 'Reviewed By',
      size: 160,
      cell: ({ row }) => <ResponsibilityCell userMap={userMap} {...getReviewedBySource(row.original)} />,
    },
    { accessorKey: 'approved', header: 'Approved', size: 100, cell: ({ cell }) => <BooleanCell value={cell.getValue() as boolean | null | undefined} /> },
    { accessorKey: 'approvedAt', header: 'Approved At', size: 130, cell: ({ cell }) => <DateCell value={cell.getValue() as string} /> },
    { accessorKey: 'reportedAt', header: 'Reported At', size: 130, cell: ({ cell }) => <DateCell value={cell.getValue() as string} /> },
    { accessorKey: 'reviewedAt', header: 'Reviewed At', size: 130, cell: ({ cell }) => <DateCell value={cell.getValue() as string} /> },
    { accessorKey: 'summary', header: 'Summary', size: 200, cell: ({ row }) => <TruncatedCell>{row.original.summary || '-'}</TruncatedCell> },
    { accessorKey: 'environmentName', header: 'Environment', size: 120, cell: ({ cell }) => <CustomEnumChipCell value={cell.getValue() as string} field="environment" /> },
    { accessorKey: 'scopeName', header: 'Scope', size: 120, cell: ({ cell }) => <CustomEnumChipCell value={cell.getValue() as string} field="scope" /> },
    { accessorKey: 'externalID', header: 'External ID', size: 160 },
    { accessorKey: 'externalOwnerID', header: 'External Owner', size: 140 },
    { accessorKey: 'externalURI', header: 'External URI', size: 160 },
    { accessorKey: 'systemOwned', header: 'System Owned', size: 120, cell: ({ cell }) => <BooleanCell value={cell.getValue() as boolean | null | undefined} /> },
    { accessorKey: 'createdAt', header: 'Created At', size: 130, cell: ({ cell }) => <DateCell value={cell.getValue() as string} /> },
    {
      accessorKey: 'createdBy',
      header: 'Created By',
      size: 160,
      cell: ({ row }) => <AuthorCell id={row.original.createdBy} userMap={userMap} tokenMap={tokenMap} />,
    },
    { accessorKey: 'updatedAt', header: 'Updated At', size: 130, cell: ({ cell }) => <DateCell value={cell.getValue() as string} variant="timesince" /> },
    {
      accessorKey: 'updatedBy',
      header: 'Updated By',
      size: 160,
      cell: ({ row }) => <AuthorCell id={row.original.updatedBy} userMap={userMap} tokenMap={tokenMap} />,
    },
    {
      accessorKey: 'relatedControls',
      header: 'Related Controls',
      cell: ({ row }) => <RelatedControlsCell controlEdges={row.original?.controls?.edges} subcontrolEdges={row.original?.subcontrols?.edges} />,
      minSize: 100,
      size: 180,
    },
    {
      accessorKey: 'tags',
      header: 'Tags',
      size: 160,
      cell: ({ row }) => <TagsCell tags={row.original.tags} wrap={false} />,
    },
  ]
}
