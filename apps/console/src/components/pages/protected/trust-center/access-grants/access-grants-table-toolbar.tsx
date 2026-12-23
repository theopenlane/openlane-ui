'use client'

import React from 'react'
import { LoaderCircle, SearchIcon } from 'lucide-react'
import { Input } from '@theopenlane/ui/input'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { type VisibilityState } from '@theopenlane/ui/table-types'
import { type AccessGrantWhereInput } from '@repo/codegen/src/schema'
import ColumnVisibilityMenu from '@/components/shared/column-visibility-menu/column-visibility-menu'
import { getMappedColumns } from '@/components/shared/crud-base/columns/get-mapped-columns'
import { TableFilter } from '@/components/shared/table-filter/table-filter'
import { ACCESS_GRANT_COLUMNS, accessGrantFilterFields } from './table-config'

const MAPPED_COLUMNS = getMappedColumns(ACCESS_GRANT_COLUMNS)

type AccessGrantsTableToolbarProps = {
  searching: boolean
  searchText: string
  onSearchChange: (value: string) => void
  columnVisibility: VisibilityState
  setColumnVisibility: React.Dispatch<React.SetStateAction<VisibilityState>>
  onFilterChange: (filters: AccessGrantWhereInput) => void
}

export const AccessGrantsTableToolbar = ({ searching, searchText, onSearchChange, columnVisibility, setColumnVisibility, onFilterChange }: AccessGrantsTableToolbarProps) => (
  <div className="my-3 flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
    <Input
      icon={searching ? <LoaderCircle className="animate-spin" size={16} /> : <SearchIcon size={16} />}
      placeholder="Search document access..."
      aria-label="Search document access"
      value={searchText}
      onChange={(event) => onSearchChange(event.currentTarget.value)}
      variant="searchTable"
      className="w-60"
    />
    <div className="flex flex-wrap items-center gap-2">
      <ColumnVisibilityMenu mappedColumns={MAPPED_COLUMNS} columnVisibility={columnVisibility} setColumnVisibility={setColumnVisibility} storageKey={TableKeyEnum.TRUST_CENTER_ACCESS_GRANTS} />
      <TableFilter filterFields={accessGrantFilterFields} onFilterChange={onFilterChange} pageKey={TableKeyEnum.TRUST_CENTER_ACCESS_GRANTS} />
    </div>
  </div>
)
