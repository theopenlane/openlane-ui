'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { DataTable } from '@theopenlane/ui/data-table'
import React, { useEffect, useMemo } from 'react'
import { type VulnerabilityWhereInput, type VulnerabilityOrderField } from '@repo/codegen/src/schema'
import { getColumns } from '@/components/pages/protected/vulnerabilities/table/columns.tsx'
import { type VulnerabilitiesNodeNonNull, useVulnerabilitiesWithFilter } from '@/lib/graphql-hooks/vulnerability'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { VULNERABILITIES_SORT_FIELDS } from './table-config'
import { type TTableProps } from '@/components/shared/crud-base/page'
import { objectName, tableKey } from './types'
import { isUlid } from '@/lib/validators'
import { useSession } from 'next-auth/react'
import { useSlaDaysByLevel } from '@/hooks/useSla'
import { useVulnerabilityRowActions } from './vulnerability-row-actions'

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
  canEdit,
  permission,
  rowHref,
}: TTableProps<VulnerabilityWhereInput>) => {
  const { data: session } = useSession()
  const canEditVulnerability = canEdit(permission?.roles, session)
  const { actions, dialogs } = useVulnerabilityRowActions(canEditVulnerability)

  const orderBy = useMemo(() => {
    if (!orderByFilter) return undefined
    return orderByFilter.map(({ field, direction }) => ({
      field: field as VulnerabilityOrderField,
      direction,
    }))
  }, [orderByFilter])

  const {
    vulnerabilitiesNodes: items,
    isLoading: fetching,
    data,
    isFetching,
    error: queryError,
  } = useVulnerabilitiesWithFilter({
    where: whereFilter,
    orderBy: orderBy,
    pagination,
    enabled: true,
  })

  const { convertToReadOnly } = usePlateEditor()

  const slaDaysByLevel = useSlaDaysByLevel()

  const userIds = useMemo(() => {
    if (!items) return []
    const ids = new Set<string>()
    items.forEach((item) => {
      if (item.internalOwnerUser?.id) ids.add(item.internalOwnerUser.id)
      if (item.createdBy && isUlid(item.createdBy)) ids.add(item.createdBy)
      if (item.updatedBy && isUlid(item.updatedBy)) ids.add(item.updatedBy)
      if (item.assignedToUser?.id) ids.add(item.assignedToUser.id)
      if (item.reviewedByUser?.id) ids.add(item.reviewedByUser.id)
    })
    return Array.from(ids)
  }, [items])

  const hasItems = useMemo(() => {
    return items && items.length > 0
  }, [items])

  useEffect(() => {
    if (onHasChange) {
      onHasChange(hasItems)
    }
  }, [hasItems, onHasChange])

  useQueryErrorNotification({ error: queryError, description: `Failed to load ${objectName.toLowerCase()}` })

  const { userMap, tokenMap, isLoading: fetchingUsers } = useAuthorMaps(userIds)

  const columns = useMemo(
    () => getColumns({ userMap, tokenMap, convertToReadOnly, selectedItems, setSelectedItems, slaDaysByLevel, ...actions }),
    [userMap, tokenMap, convertToReadOnly, selectedItems, setSelectedItems, slaDaysByLevel, actions],
  )

  return (
    <>
      <DataTable<VulnerabilitiesNodeNonNull>
        columns={columns}
        sortFields={VULNERABILITIES_SORT_FIELDS}
        onSortChange={onSortChange}
        data={items}
        loading={fetching || fetchingUsers}
        sorting={orderBy}
        rowHref={rowHref}
        pagination={pagination}
        onPaginationChange={onPaginationChange}
        paginationMeta={{
          totalCount: data?.vulnerabilities.totalCount,
          pageInfo: data?.vulnerabilities?.pageInfo,
          isLoading: isFetching,
        }}
        columnVisibility={columnVisibility}
        setColumnVisibility={setColumnVisibility}
        tableKey={tableKey}
        noDataMarkup={<TableEmptyState />}
      />
      {dialogs}
    </>
  )
}

TableComponent.displayName = 'VulnerabilitiesTable'
export default TableComponent
