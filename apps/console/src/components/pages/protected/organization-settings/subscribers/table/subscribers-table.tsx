'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { useMemo, useState } from 'react'
import { DataTable } from '@theopenlane/ui/data-table'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { useGetAllSubscribers } from '@/lib/graphql-hooks/subscriber'
import { exportableSubscriberColumns, subscribersColumns } from '@/components/pages/protected/organization-settings/subscribers/table/columns.tsx'
import SubscribersTableToolbar from '@/components/pages/protected/organization-settings/subscribers/table/subscribers-table-toolbar.tsx'
import { OrderDirection, SubscriberOrderField, type SubscriberWhereInput } from '@repo/codegen/src/schema.ts'
import { SUBSCRIBERS_SORT_FIELDS } from '@/components/pages/protected/organization-settings/subscribers/table/table-config.ts'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useDebounce } from '@uidotdev/usehooks'
import { exportToCSV } from '@/utils/exportToCSV'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { TableKeyEnum } from '@theopenlane/ui/table-key'

export const SubscribersTable = () => {
  const [filters, setFilters] = useState<SubscriberWhereInput | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const debouncedSearch = useDebounce(searchTerm, 300)
  const [pagination, setPagination, resetPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.SUBSCRIBER)
  const [orderBy, setOrderBy] = useOrgTableSort(TableKeyEnum.SUBSCRIBER, SubscriberOrderField, [
    {
      field: SubscriberOrderField.created_at,
      direction: OrderDirection.DESC,
    },
  ])

  const whereFilter = useMemo(() => {
    return {
      ...filters,
      emailContainsFold: debouncedSearch,
    }
  }, [filters, debouncedSearch])

  const { subscribers, error, isLoading, paginationMeta } = useGetAllSubscribers({
    where: whereFilter,
    orderBy,
    pagination,
    enabled: !!filters,
  })

  const handleExport = () => {
    exportToCSV(subscribers, exportableSubscriberColumns, 'subscribers')
  }

  useQueryErrorNotification({ error, description: 'Failed to load subscribers' })

  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
    resetPagination()
  }

  return (
    <div>
      <TableEmptyStateProvider noun="subscriber" searchTerm={searchTerm} onSearchChange={handleSearchChange}>
        <SubscribersTableToolbar onFilterChange={setFilters} searchTerm={searchTerm} setSearchTerm={handleSearchChange} handleExport={handleExport} />
        <DataTable
          columns={subscribersColumns}
          data={subscribers}
          sorting={orderBy}
          sortFields={SUBSCRIBERS_SORT_FIELDS}
          onSortChange={setOrderBy}
          loading={isLoading}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          tableKey={TableKeyEnum.SUBSCRIBER}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </div>
  )
}
