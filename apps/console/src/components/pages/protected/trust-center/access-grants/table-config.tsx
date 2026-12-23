import { Building2, Calendar, CalendarClock, CircleDot, FileText, Mail } from 'lucide-react'
import { type ColumnDef, type VisibilityState } from '@theopenlane/ui/table-types'
import { Badge } from '@theopenlane/ui/badge'
import { AccessGrantAccessGrantScope, type AccessGrantWhereInput } from '@repo/codegen/src/schema'
import { DateCell } from '@/components/shared/crud-base/columns/date-cell'
import { enumValuesToOptions } from '@/components/shared/enum-mapper/common-enum'
import { type AccessGrantNode } from '@/lib/graphql-hooks/access-grant'
import { defineFilterFields } from '@/types'
import { ACCESS_GRANT_DISPLAY_STATUSES, accessGrantDocumentsLabel, accessGrantStatusLabel, accessGrantStatusWhere, type TAccessGrantDisplayStatus } from './access-grant-status'

const DISPLAY_STATUS_FILTER_KEY = 'displayStatus'

export const ACCESS_GRANT_DEFAULT_VISIBILITY: VisibilityState = { grantedAt: false }

export const ACCESS_GRANT_COLUMNS: ColumnDef<AccessGrantNode>[] = [
  { accessorKey: 'email', header: 'Email', size: 220 },
  { accessorKey: 'name', header: 'Name', cell: ({ row }) => row.original.name || '-', size: 140 },
  { accessorKey: 'companyName', header: 'Company', cell: ({ row }) => row.original.companyName || '-', size: 140 },
  { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant="document">{accessGrantStatusLabel(row.original)}</Badge>, size: 110 },
  { accessorKey: 'scope', header: 'Documents', cell: ({ row }) => accessGrantDocumentsLabel(row.original), size: 140 },
  { accessorKey: 'grantedAt', header: 'Approved On', cell: ({ row }) => <DateCell value={row.original.grantedAt} />, size: 164 },
  { accessorKey: 'expiresAt', header: 'Expires', cell: ({ row }) => <DateCell value={row.original.expiresAt} />, size: 164 },
]

export const accessGrantFilterFields = defineFilterFields<AccessGrantWhereInput, typeof DISPLAY_STATUS_FILTER_KEY>()([
  {
    key: DISPLAY_STATUS_FILTER_KEY,
    label: 'Status',
    type: 'multiselect',
    options: enumValuesToOptions(ACCESS_GRANT_DISPLAY_STATUSES),
    icon: CircleDot,
  },
  {
    key: 'emailContainsFold',
    label: 'Email',
    type: 'text',
    icon: Mail,
  },
  {
    key: 'companyNameContainsFold',
    label: 'Company',
    type: 'text',
    icon: Building2,
  },
  {
    key: 'scopeIn',
    label: 'Documents',
    type: 'multiselect',
    options: [
      { value: AccessGrantAccessGrantScope.ALL, label: 'Full access' },
      { value: AccessGrantAccessGrantScope.SELECTED, label: 'Selected documents' },
    ],
    icon: FileText,
  },
  {
    key: 'grantedAt',
    label: 'Approved On',
    type: 'dateRange',
    icon: Calendar,
    nullableKey: 'grantedAt',
  },
  {
    key: 'expiresAt',
    label: 'Expires',
    type: 'dateRange',
    icon: CalendarClock,
    nullableKey: 'expiresAt',
  },
])

export const mapAccessGrantFilterKey = (key: string, value: unknown): AccessGrantWhereInput => {
  if (key === DISPLAY_STATUS_FILTER_KEY) return accessGrantStatusWhere(value as TAccessGrantDisplayStatus[])
  return { [key]: value }
}

export const accessGrantSearchWhere = (term: string): AccessGrantWhereInput => (term ? { or: [{ emailContainsFold: term }, { nameContainsFold: term }, { companyNameContainsFold: term }] } : {})
