'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import React, { useMemo, useState } from 'react'
import { useDebounce } from '@uidotdev/usehooks'
import { type ColumnDef } from '@theopenlane/ui/table-types'
import { DataTable } from '@theopenlane/ui/data-table'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import type { FindingWhereInput } from '@repo/codegen/src/schema'
import type { TPagination } from '@theopenlane/ui/pagination-types'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useFindingsWithFilter, type FindingsNodeNonNull } from '@/lib/graphql-hooks/finding'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { getColumns } from '@/components/pages/protected/findings/table/columns'
import { buildAssociationFilter } from '@/components/pages/protected/controls/tabs/shared/documentation-shared'
import { mergeWhere, SearchFilterBar } from '@/components/shared/crud-base/tabs/shared'
import { useSmartRouter } from '@/hooks/useSmartRouter'

type FindingsTableProps = {
  controlId?: string
  subcontrolIds: string[]
}

const HIDDEN_COLUMNS: Record<string, boolean> = {
  id: false,
  numericSeverity: false,
  score: false,
  exploitability: false,
  impact: false,
  vector: false,
  open: false,
  production: false,
  validated: false,
  public: false,
  blocksProduction: false,
  externalID: false,
  externalOwnerID: false,
  externalURI: false,
  source: false,
  findingClass: false,
  remediationSLA: false,
  environmentName: false,
  scopeName: false,
  reportedAt: false,
  eventTime: false,
  sourceUpdatedAt: false,
  createdAt: false,
  createdBy: false,
  updatedAt: false,
  updatedBy: false,
  displayID: false,
}

const FindingsTable: React.FC<FindingsTableProps> = ({ controlId, subcontrolIds }) => {
  const { replace } = useSmartRouter()
  const associationFilter = useMemo(() => buildAssociationFilter(controlId, subcontrolIds), [controlId, subcontrolIds])

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [pagination, setPagination] = useState<TPagination>(DEFAULT_PAGINATION)

  const where = useMemo<FindingWhereInput>(() => {
    const base: FindingWhereInput = {}
    if (debouncedSearch) {
      base.displayNameContainsFold = debouncedSearch
    }
    return mergeWhere<FindingWhereInput>([associationFilter as FindingWhereInput, base])
  }, [associationFilter, debouncedSearch])

  const { findingsNodes, data, isLoading, isFetching } = useFindingsWithFilter({
    where,
    pagination,
    enabled: true,
  })

  const memberIds = useMemo(() => [...new Set(findingsNodes.flatMap((f) => [f.createdBy, f.updatedBy]).filter((id): id is string => typeof id === 'string' && id.length > 0))], [findingsNodes])

  const { userMap, tokenMap } = useAuthorMaps(memberIds)

  const columns = useMemo<ColumnDef<FindingsNodeNonNull>[]>(() => {
    const allCols = getColumns({ userMap, tokenMap, selectedItems: [], setSelectedItems: () => {} })
    return allCols
      .filter((col) => 'accessorKey' in col && col.accessorKey !== 'select')
      .map((col) => {
        if ('accessorKey' in col && col.accessorKey === 'displayName') {
          return {
            ...col,
            cell: ({ row }: { row: { original: FindingsNodeNonNull } }) => (
              <button type="button" onClick={() => replace({ findingId: row.original.id })} className="block truncate text-hyperlink hover:underline">
                {row.original.displayName || ''}
              </button>
            ),
          }
        }
        return col
      })
  }, [userMap, tokenMap, replace])

  const paginationMeta = useMemo(
    () => ({
      totalCount: data?.findings?.totalCount ?? 0,
      pageInfo: data?.findings?.pageInfo,
      isLoading: isFetching,
    }),
    [data, isFetching],
  )

  return (
    <div>
      <h3 className="text-base font-semibold mb-2">Findings</h3>
      <TableEmptyStateProvider noun="finding" searchTerm={search} onSearchChange={setSearch}>
        <div className="mb-3">
          <SearchFilterBar placeholder="Search findings" isSearching={search !== debouncedSearch} searchValue={search} onSearchChange={setSearch} filterFields={null} onFilterChange={() => {}} />
        </div>
        <DataTable
          columns={columns}
          data={findingsNodes}
          loading={isLoading}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          tableKey={TableKeyEnum.CONTROL_FINDINGS}
          columnVisibility={HIDDEN_COLUMNS}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </div>
  )
}

export default FindingsTable
