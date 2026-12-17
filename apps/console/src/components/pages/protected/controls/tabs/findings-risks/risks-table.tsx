'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import React, { useMemo, useState } from 'react'
import ObjectSheetLink from '@/components/shared/object-sheet-link/object-sheet-link'
import { ObjectAssociationNodeEnum } from '@/components/shared/object-association/types/object-association-types'
import { useOpenObjectSheet } from '@/providers/sheet-navigation-provider'
import { useDebounce } from '@uidotdev/usehooks'
import { DataTable } from '@theopenlane/ui/data-table'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { type ColumnDef } from '@theopenlane/ui/table-types'
import type { RiskTableFieldsFragment, RiskWhereInput } from '@repo/codegen/src/schema'
import type { TPagination } from '@theopenlane/ui/pagination-types'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useRisks } from '@/lib/graphql-hooks/risk'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { getRiskColumns } from '@/components/pages/protected/risks/table/columns'
import { buildAssociationFilter } from '@/components/pages/protected/controls/tabs/shared/documentation-shared'
import { mergeWhere, SearchFilterBar } from '@/components/shared/crud-base/tabs/shared'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'

type RisksTableProps = {
  controlId?: string
  subcontrolIds: string[]
}

const HIDDEN_COLUMNS: Record<string, boolean> = {
  id: false,
  businessCosts: false,
  category: false,
  delegate: false,
  details: false,
  impact: false,
  likelihood: false,
  residualImpact: false,
  residualLikelihood: false,
  mitigation: false,
  createdBy: false,
  createdAt: false,
  updatedBy: false,
}

const RisksTable: React.FC<RisksTableProps> = ({ controlId, subcontrolIds }) => {
  const associationFilter = useMemo(() => buildAssociationFilter(controlId, subcontrolIds), [controlId, subcontrolIds])
  const { convertToReadOnly } = usePlateEditor()

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [pagination, setPagination] = useState<TPagination>(DEFAULT_PAGINATION)

  const where = useMemo<RiskWhereInput>(() => {
    const base: RiskWhereInput = {}
    if (debouncedSearch) {
      base.nameContainsFold = debouncedSearch
    }
    return mergeWhere<RiskWhereInput>([associationFilter as RiskWhereInput, base])
  }, [associationFilter, debouncedSearch])

  const { risks, paginationMeta, isLoading } = useRisks({
    where,
    pagination,
    enabled: true,
  })

  const memberIds = useMemo(() => [...new Set(risks.flatMap((r) => [r.createdBy, r.updatedBy]).filter((id): id is string => typeof id === 'string' && id.length > 0))], [risks])

  const { userMap, tokenMap } = useAuthorMaps(memberIds)
  const openObjectSheet = useOpenObjectSheet()

  const { columns } = useMemo(() => getRiskColumns({ userMap, tokenMap, convertToReadOnly, selectedRisks: [], setSelectedRisks: () => {} }), [userMap, tokenMap, convertToReadOnly])

  const filteredColumns = useMemo<ColumnDef<RiskTableFieldsFragment>[]>(
    () =>
      columns
        .filter((col) => 'accessorKey' in col && col.accessorKey !== 'select')
        .map((col) => {
          if ('accessorKey' in col && col.accessorKey === 'name') {
            return {
              ...col,
              cell: ({ row }: { row: { original: RiskTableFieldsFragment } }) => (
                <div className="truncate">
                  <ObjectSheetLink id={row.original.id} kind={ObjectAssociationNodeEnum.RISKS} label={row.original.name || ''} onOpenSheet={openObjectSheet} />
                </div>
              ),
            }
          }
          return col
        }) as ColumnDef<RiskTableFieldsFragment>[],
    [columns, openObjectSheet],
  )

  return (
    <div>
      <h3 className="text-base font-semibold mb-2">Risks</h3>
      <TableEmptyStateProvider noun="risk" searchTerm={search} onSearchChange={setSearch}>
        <div className="mb-3">
          <SearchFilterBar placeholder="Search risks" isSearching={search !== debouncedSearch} searchValue={search} onSearchChange={setSearch} filterFields={null} onFilterChange={() => {}} />
        </div>
        <DataTable
          columns={filteredColumns}
          data={risks}
          loading={isLoading}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          tableKey={TableKeyEnum.CONTROL_RISKS}
          columnVisibility={HIDDEN_COLUMNS}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </div>
  )
}

export default RisksTable
