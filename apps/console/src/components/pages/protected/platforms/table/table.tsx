'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { DataTable } from '@theopenlane/ui/data-table'
import React, { useEffect, useMemo } from 'react'
import { type PlatformWhereInput, type PlatformOrderField } from '@repo/codegen/src/schema'
import { type PlatformsNodeNonNull, usePlatformsWithFilter } from '@/lib/graphql-hooks/platform'
import { useOrgMemberMap } from '@/lib/graphql-hooks/member'
import { useSmartRouter } from '@/hooks/useSmartRouter'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { PLATFORMS_SORT_FIELDS } from './table-config'
import { getColumns } from './columns'
import { type TTableProps } from '@/components/shared/crud-base/page'
import { objectName, tableKey } from './types'

const TableComponent = ({
  onSortChange,
  pagination,
  onPaginationChange,
  whereFilter,
  orderByFilter,
  columnVisibility,
  setColumnVisibility,
  onHasChange,
  selectedItems,
  setSelectedItems,
  onRowClick,
  rowHref,
}: TTableProps<PlatformWhereInput>) => {
  const { replace } = useSmartRouter()

  const orderBy = useMemo(() => {
    if (!orderByFilter) return undefined
    return orderByFilter.map(({ field, direction }) => ({
      field: field as PlatformOrderField,
      direction,
    }))
  }, [orderByFilter])

  const {
    platformsNodes: items,
    isLoading: fetching,
    data,
    isFetching,
    error,
  } = usePlatformsWithFilter({
    where: whereFilter ?? undefined,
    orderBy,
    pagination,
    enabled: true,
  })

  const { userMap, isFetching: fetchingUsers } = useOrgMemberMap(items.flatMap((platform) => [platform.businessOwnerUserID, platform.technicalOwnerUserID]))

  const hasItems = useMemo(() => items && items.length > 0, [items])

  useEffect(() => {
    if (onHasChange) {
      onHasChange(hasItems)
    }
  }, [hasItems, onHasChange])

  useQueryErrorNotification({ error, description: `Failed to load ${objectName.toLowerCase()}s` })

  const columns = useMemo(() => getColumns({ userMap, selectedItems, setSelectedItems }), [userMap, selectedItems, setSelectedItems])

  return (
    <DataTable<PlatformsNodeNonNull>
      columns={columns}
      sortFields={PLATFORMS_SORT_FIELDS}
      onSortChange={onSortChange}
      data={items}
      loading={fetching || fetchingUsers}
      sorting={orderBy}
      onRowClick={(item) => {
        if (onRowClick) {
          onRowClick(item)
        } else {
          replace({ id: item.id })
        }
      }}
      rowHref={rowHref}
      pagination={pagination}
      onPaginationChange={onPaginationChange}
      paginationMeta={{
        totalCount: data?.platforms?.totalCount,
        pageInfo: data?.platforms?.pageInfo,
        isLoading: isFetching,
      }}
      columnVisibility={columnVisibility}
      setColumnVisibility={setColumnVisibility}
      tableKey={tableKey}
      noDataMarkup={<TableEmptyState />}
    />
  )
}

TableComponent.displayName = 'PlatformsTable'
export default TableComponent
