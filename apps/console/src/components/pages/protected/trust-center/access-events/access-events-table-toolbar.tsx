'use client'

import React from 'react'
import { LoaderCircle, SearchIcon } from 'lucide-react'
import { Input } from '@theopenlane/ui/input'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { type VisibilityState } from '@theopenlane/ui/table-types'
import { type AccessEventWhereInput } from '@repo/codegen/src/schema'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import ColumnVisibilityMenu from '@/components/shared/column-visibility-menu/column-visibility-menu'
import { getMappedColumns } from '@/components/shared/crud-base/columns/get-mapped-columns'
import { tableActionAnchor } from '@/components/shared/element-anchor/element-anchor'
import ExportMenuItem from '@/components/shared/export/export-menu-item'
import Menu from '@/components/shared/menu/menu'
import { TableFilter } from '@/components/shared/table-filter/table-filter'
import { ACCESS_EVENT_COLUMNS, accessEventFilterFields } from './table-config'

const MAPPED_COLUMNS = getMappedColumns(ACCESS_EVENT_COLUMNS)

type AccessEventsTableToolbarProps = {
  searching: boolean
  searchText: string
  onSearchChange: (value: string) => void
  columnVisibility: VisibilityState
  setColumnVisibility: React.Dispatch<React.SetStateAction<VisibilityState>>
  onFilterChange: (filters: AccessEventWhereInput) => void
  onExport: () => void
  isExporting: boolean
  exportEnabled: boolean
}

export const AccessEventsTableToolbar = ({
  searching,
  searchText,
  onSearchChange,
  columnVisibility,
  setColumnVisibility,
  onFilterChange,
  onExport,
  isExporting,
  exportEnabled,
}: AccessEventsTableToolbarProps) => (
  <div className="my-3 flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
    <Input
      icon={searching ? <LoaderCircle className="animate-spin" size={16} /> : <SearchIcon size={16} />}
      placeholder="Search access events..."
      aria-label="Search access events"
      value={searchText}
      onChange={(event) => onSearchChange(event.currentTarget.value)}
      variant="searchTable"
      className="w-60"
    />
    <div className="flex flex-wrap items-center gap-2">
      <Menu
        closeOnSelect={true}
        triggerAnchor={tableActionAnchor(ObjectTypes.ACCESS_EVENT, 'actions-menu')}
        content={(close) => (
          <ExportMenuItem onExport={onExport} onSelected={close} isExporting={isExporting} disabled={!exportEnabled} anchor={tableActionAnchor(ObjectTypes.ACCESS_EVENT, 'export')} />
        )}
      />
      <ColumnVisibilityMenu mappedColumns={MAPPED_COLUMNS} columnVisibility={columnVisibility} setColumnVisibility={setColumnVisibility} storageKey={TableKeyEnum.TRUST_CENTER_ACCESS_EVENTS} />
      <TableFilter filterFields={accessEventFilterFields} onFilterChange={onFilterChange} pageKey={TableKeyEnum.TRUST_CENTER_ACCESS_EVENTS} />
    </div>
  </div>
)
