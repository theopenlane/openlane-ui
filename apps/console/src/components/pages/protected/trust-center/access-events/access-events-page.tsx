'use client'

import React, { use, useEffect, useMemo, useState } from 'react'
import { type VisibilityState } from '@theopenlane/ui/table-types'
import { DataTable } from '@theopenlane/ui/data-table'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { useAsyncCommandSearch } from '@theopenlane/ui/use-async-command-search'
import { useOrgTablePagination } from '@/hooks/use-org-table-state'
import { useStorageSearch } from '@/hooks/useStorageSearch'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu'
import useFileExport from '@/components/shared/export/use-file-export'
import { whereGenerator } from '@/components/shared/table-filter/where-generator'
import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { ExportExportFormat, ExportExportType, type AccessEventWhereInput } from '@repo/codegen/src/schema'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useGetAccessEvents } from '@/lib/graphql-hooks/access-event'
import { useGetTrustCenter } from '@/lib/graphql-hooks/trust-center'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { AccessEventsNote } from './access-events-note'
import { AccessEventsTableToolbar } from './access-events-table-toolbar'
import { ACCESS_EVENT_COLUMNS, ACCESS_EVENT_EXPORT_FIELDS, ACCESS_EVENT_ORDER, accessEventSearchWhere, mapAccessEventFilterKey } from './table-config'

const AccessEventsPage = () => {
  const { setCrumbs } = use(BreadcrumbContext)
  const [searchTerm, setSearchTerm] = useStorageSearch(ObjectTypes.ACCESS_EVENT)
  const { searchText, setSearchText, debouncedTerm, getIsSearching } = useAsyncCommandSearch({ controlled: { value: searchTerm, onValueChange: setSearchTerm } })
  const [filters, setFilters] = useState<AccessEventWhereInput | null>(null)
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.TRUST_CENTER_ACCESS_EVENTS, {}))
  const { handleExport } = useFileExport()

  const { data: trustCenterData } = useGetTrustCenter()
  const trustCenterID = trustCenterData?.trustCenters?.edges?.[0]?.node?.id ?? ''

  const where = useMemo<AccessEventWhereInput>(
    () => ({ trustCenterID, ...accessEventSearchWhere(debouncedTerm), ...whereGenerator<AccessEventWhereInput>(filters, mapAccessEventFilterKey) }),
    [trustCenterID, debouncedTerm, filters],
  )
  const ready = filters !== null && !!trustCenterID
  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.TRUST_CENTER_ACCESS_EVENTS, {
    restorePage: { where: { search: debouncedTerm, filters }, orderBy: ACCESS_EVENT_ORDER, ready: filters !== null },
  })
  const { events, paginationMeta, isPending, isPlaceholderData, error } = useGetAccessEvents({ where, pagination, orderBy: ACCESS_EVENT_ORDER, enabled: ready })
  useQueryErrorNotification({ error, description: 'Failed to load access events' })

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Trust Center', href: '/trust-center/overview' },
      { label: 'Access events', href: '/trust-center/access-events' },
    ])
  }, [setCrumbs])

  const handleExportFile = () => {
    void handleExport({
      exportType: ExportExportType.ACCESS_EVENT,
      filters: JSON.stringify(where),
      fields: ACCESS_EVENT_EXPORT_FIELDS,
      format: ExportExportFormat.CSV,
    })
  }

  return (
    <div className="p-4">
      <div className="mb-4">
        <h2 className="text-xl font-semibold">Access events</h2>
        <p className="mt-1 text-sm text-muted-foreground">Every time someone listed, viewed or downloaded protected trust center content.</p>
      </div>
      <AccessEventsNote />

      <TableEmptyStateProvider noun="access event" searchTerm={searchText} onSearchChange={setSearchText}>
        <AccessEventsTableToolbar
          searching={getIsSearching(isPlaceholderData)}
          searchText={searchText}
          onSearchChange={setSearchText}
          columnVisibility={columnVisibility}
          setColumnVisibility={setColumnVisibility}
          onFilterChange={setFilters}
          onExport={handleExportFile}
          exportEnabled={ready && events.length > 0}
        />
        <DataTable
          columns={ACCESS_EVENT_COLUMNS}
          data={isPlaceholderData ? [] : events}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          loading={isPending || isPlaceholderData}
          columnVisibility={columnVisibility}
          tableKey={TableKeyEnum.TRUST_CENTER_ACCESS_EVENTS}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </div>
  )
}

export default AccessEventsPage
