'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import React, { useMemo, useState } from 'react'
import { useDebounce } from '@uidotdev/usehooks'
import { type ColumnDef } from '@theopenlane/ui/table-types'
import { DataTable } from '@theopenlane/ui/data-table'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import type { AssetWhereInput } from '@repo/codegen/src/schema'
import type { TPagination } from '@theopenlane/ui/pagination-types'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useAssetsWithFilter, type AssetsNodeNonNull } from '@/lib/graphql-hooks/asset'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { getColumns } from '@/components/pages/protected/assets/table/columns'
import { SearchFilterBar } from '@/components/shared/crud-base/tabs/shared'
import { useSmartRouter } from '@/hooks/useSmartRouter'

type AssetsTableProps = {
  controlId?: string
}

const HIDDEN_COLUMNS: Record<string, boolean> = {
  id: false,
  name: false,
  accessModelName: false,
  assetDataClassificationName: false,
  assetSubtypeName: false,
  costCenter: false,
  cpe: false,
  createdAt: false,
  createdBy: false,
  criticalityName: false,
  description: false,
  containsPii: false,
  encryptionStatusName: false,
  estimatedMonthlyCost: false,
  identifier: false,
  physicalLocation: false,
  purchaseDate: false,
  region: false,
  securityTierName: false,
  sourceIdentifier: false,
  sourceType: false,
  tags: false,
  updatedBy: false,
  website: false,
}

const AssetsTable: React.FC<AssetsTableProps> = ({ controlId }) => {
  const { replace } = useSmartRouter()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [pagination, setPagination] = useState<TPagination>(DEFAULT_PAGINATION)

  const where = useMemo<AssetWhereInput>(() => {
    const base: AssetWhereInput = {}
    if (controlId) {
      base.hasControlsWith = [{ id: controlId }]
    }
    if (debouncedSearch) {
      base.nameContainsFold = debouncedSearch
    }
    return base
  }, [controlId, debouncedSearch])

  const { assetsNodes, data, isLoading, isFetching } = useAssetsWithFilter({
    where,
    pagination,
    enabled: Boolean(controlId),
  })

  const memberIds = useMemo(
    () => [...new Set(assetsNodes.flatMap((a) => [a.createdBy, a.updatedBy, a.internalOwnerUser?.id]).filter((id): id is string => typeof id === 'string' && id.length > 0))],
    [assetsNodes],
  )

  const { userMap, tokenMap } = useAuthorMaps(memberIds)

  const columns = useMemo<ColumnDef<AssetsNodeNonNull>[]>(() => {
    const allCols = getColumns({ userMap, tokenMap, selectedItems: [], setSelectedItems: () => {} })
    return allCols
      .filter((col) => 'accessorKey' in col && col.accessorKey !== 'select')
      .map((col) => {
        if ('accessorKey' in col && col.accessorKey === 'displayName') {
          return {
            ...col,
            cell: ({ row }: { row: { original: AssetsNodeNonNull } }) => (
              <button type="button" onClick={() => replace({ assetId: row.original.id })} className="block truncate text-hyperlink hover:underline">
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
      totalCount: data?.assets?.totalCount ?? 0,
      pageInfo: data?.assets?.pageInfo,
      isLoading: isFetching,
    }),
    [data, isFetching],
  )

  return (
    <div>
      <h3 className="text-base font-semibold mb-2">Assets</h3>
      <TableEmptyStateProvider noun="asset" searchTerm={search} onSearchChange={setSearch}>
        <div className="mb-3">
          <SearchFilterBar placeholder="Search assets" isSearching={search !== debouncedSearch} searchValue={search} onSearchChange={setSearch} filterFields={null} onFilterChange={() => {}} />
        </div>
        <DataTable
          columns={columns}
          data={assetsNodes}
          loading={isLoading}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          tableKey={TableKeyEnum.CONTROL_ASSETS}
          columnVisibility={HIDDEN_COLUMNS}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </div>
  )
}

export default AssetsTable
