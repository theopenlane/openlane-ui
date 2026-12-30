import { TableFilter } from '@/components/shared/table-filter/table-filter'
import React from 'react'
import { type PENDING_INVITES_FILTER_FIELDS } from '@/components/pages/protected/user-management/members/table/table-config.ts'
import { type InviteWhereInput } from '@repo/codegen/src/schema'
import { type TableKeyEnum } from '@theopenlane/ui/table-key'

type InvitesTableToolbarProps = {
  filterFields: typeof PENDING_INVITES_FILTER_FIELDS
  tableKey: typeof TableKeyEnum.ORG_INVITE | typeof TableKeyEnum.ORG_INVITE_HISTORY
  onFilterChange: (filters: InviteWhereInput) => void
}

const InvitesTableToolbar = ({ filterFields, tableKey, onFilterChange }: InvitesTableToolbarProps) => (
  <div className="my-2 flex items-center gap-2">
    <div className="flex grow flex-row items-center justify-end gap-2">
      <TableFilter filterFields={filterFields} onFilterChange={onFilterChange} pageKey={tableKey} />
    </div>
  </div>
)

export default InvitesTableToolbar
