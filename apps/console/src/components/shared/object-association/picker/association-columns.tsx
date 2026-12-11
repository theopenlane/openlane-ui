import { type ReactNode } from 'react'
import StandardChip from '@/components/pages/protected/standards/shared/standard-chip'
import { DateCell } from '@/components/shared/crud-base/columns/date-cell'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { DocumentIconMapper } from '@/components/shared/enum-mapper/policy-enum'
import { RiskIconMapper } from '@/components/shared/enum-mapper/risk-enum'
import { ObjectTypeObjects, type TableRow } from '@/components/shared/object-association/object-association-config'

export type TAssociationColumn = {
  header: string
  render: (row: TableRow) => ReactNode
}

const EMPTY_VALUE = '-'

const FRAMEWORK_COLUMN: TAssociationColumn = { header: 'Framework', render: ({ referenceFramework }) => <StandardChip referenceFramework={referenceFramework ?? undefined} /> }

const COLUMN_VISIBILITY = ['hidden @md:table-cell', 'hidden @xl:table-cell', 'hidden @2xl:table-cell']

export const getColumnVisibility = (index: number): string => COLUMN_VISIBILITY[Math.min(index, COLUMN_VISIBILITY.length - 1)]

const statusColumn = (icons: Record<string, ReactNode>): TAssociationColumn => ({
  header: 'Status',
  render: ({ status }) =>
    status ? (
      <span className="flex min-w-0 items-center gap-2">
        {icons[status]}
        <span className="truncate">{getEnumLabel(status)}</span>
      </span>
    ) : (
      EMPTY_VALUE
    ),
})

const responsibleColumn = (header: string): TAssociationColumn => ({ header, render: ({ responsibleName }) => responsibleName || EMPTY_VALUE })

const UPDATED_COLUMN: TAssociationColumn = { header: 'Updated', render: ({ updatedAt }) => <DateCell value={updatedAt} /> }

const DOCUMENT_COLUMNS: readonly TAssociationColumn[] = [statusColumn(DocumentIconMapper), responsibleColumn('Approver'), UPDATED_COLUMN]

const ASSOCIATION_COLUMNS: Partial<Record<ObjectTypeObjects, readonly TAssociationColumn[]>> = {
  [ObjectTypeObjects.CONTROL]: [FRAMEWORK_COLUMN, { header: 'Category', render: ({ category }) => category || EMPTY_VALUE }],
  [ObjectTypeObjects.SUB_CONTROL]: [FRAMEWORK_COLUMN, { header: 'Parent control', render: ({ parentRefCode }) => parentRefCode || EMPTY_VALUE }],
  [ObjectTypeObjects.RISK]: [statusColumn(RiskIconMapper), responsibleColumn('Stakeholder'), UPDATED_COLUMN],
  [ObjectTypeObjects.INTERNAL_POLICY]: DOCUMENT_COLUMNS,
  [ObjectTypeObjects.PROCEDURE]: DOCUMENT_COLUMNS,
  [ObjectTypeObjects.ASSET]: [
    { header: 'Type', render: ({ assetType }) => getEnumLabel(assetType ?? undefined) || EMPTY_VALUE },
    { header: 'Environment', render: ({ environmentName }) => environmentName || EMPTY_VALUE },
  ],
}

export const getAssociationColumns = (objectType: ObjectTypeObjects): readonly TAssociationColumn[] => ASSOCIATION_COLUMNS[objectType] ?? []

export const SUBCONTROL_CHILD_COLUMNS: readonly TAssociationColumn[] = [
  { header: 'Framework', render: () => 'Subcontrol' },
  { header: 'Category', render: ({ parentRefCode }) => (parentRefCode ? `of ${parentRefCode}` : EMPTY_VALUE) },
]
