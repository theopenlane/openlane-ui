import { TableFilter } from '@/components/shared/table-filter/table-filter'
import React from 'react'
import { LoaderCircle, SearchIcon } from 'lucide-react'
import { Input } from '@theopenlane/ui/input'
import { type PENDING_INVITES_FILTER_FIELDS } from '@/components/pages/protected/user-management/members/table/table-config.ts'
import { type InviteWhereInput } from '@repo/codegen/src/schema'
import { type TableKeyEnum } from '@theopenlane/ui/table-key'

type InvitesTableToolbarProps = {
  filterFields: typeof PENDING_INVITES_FILTER_FIELDS
  tableKey: typeof TableKeyEnum.ORG_INVITE | typeof TableKeyEnum.ORG_INVITE_HISTORY
  onFilterChange: (filters: InviteWhereInput) => void
  searchTerm: string
  onSearchChange: (searchTerm: string) => void
  isSearching: boolean
}

const InvitesTableToolbar = ({ filterFields, tableKey, onFilterChange, searchTerm, onSearchChange, isSearching }: InvitesTableToolbarProps) => (
  <div className="my-2 flex items-center gap-2">
    <Input
      icon={isSearching ? <LoaderCircle className="animate-spin" size={16} /> : <SearchIcon size={16} />}
      placeholder="Search by email"
      aria-label="Search by email"
      value={searchTerm}
      onChange={(event) => onSearchChange(event.currentTarget.value)}
      variant="searchTable"
    />
    <div className="flex grow flex-row items-center justify-end gap-2">
      <TableFilter filterFields={filterFields} onFilterChange={onFilterChange} pageKey={tableKey} />
    </div>
  </div>
)

export default InvitesTableToolbar
