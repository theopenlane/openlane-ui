import { Building2, Calendar, CircleDot, FileText, Mail } from 'lucide-react'
import { type ColumnDef } from '@theopenlane/ui/table-types'
import { Badge } from '@theopenlane/ui/badge'
import { AccessEventAccessEventAction, AccessEventOrderField, ExportExportFormat, ExportExportType, OrderDirection, type AccessEventWhereInput } from '@repo/codegen/src/schema'
import { enumValuesToOptions, getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { type AccessEventNode } from '@/lib/graphql-hooks/access-event'
import { defineFilterFields } from '@/types'
import { formatDateTimeWithZone } from '@/utils/date'

const AGENCY_FILTER_KEY = 'grantAgency'

export const ACCESS_EVENT_ORDER = [{ field: AccessEventOrderField.occurred_at, direction: OrderDirection.DESC }]

export const ACCESS_EVENT_SORT_FIELDS = [
  { key: AccessEventOrderField.occurred_at, label: 'Time' },
  { key: AccessEventOrderField.subject_email, label: 'Email' },
  { key: AccessEventOrderField.action, label: 'Action' },
  { key: AccessEventOrderField.resource_type, label: 'Resource Type' },
]

const ACCESS_EVENT_EXPORT_FIELDS = [
  'occurredAt',
  'action',
  'subjectName',
  'subjectEmail',
  'resourceType',
  'resourceID',
  'resourcePath',
  'fileID',
  'host',
  'ipAddress',
  'userAgent',
  'accessGrantID',
  'eventID',
]

// accessEventExport is the CSV export of the access events a filter matches
export const accessEventExport = (where: AccessEventWhereInput) => ({
  exportType: ExportExportType.ACCESS_EVENT,
  filters: JSON.stringify(where),
  fields: ACCESS_EVENT_EXPORT_FIELDS,
  format: ExportExportFormat.CSV,
})

const occurredAtColumn: ColumnDef<AccessEventNode> = {
  accessorKey: 'occurredAt',
  header: 'Time',
  cell: ({ row }) => <span className="whitespace-nowrap">{formatDateTimeWithZone(row.original.occurredAt)}</span>,
  size: 240,
}

const eventDetailColumns: ColumnDef<AccessEventNode>[] = [
  { accessorKey: 'action', header: 'Action', cell: ({ row }) => <Badge variant="document">{getEnumLabel(row.original.action)}</Badge>, size: 110 },
  { accessorKey: 'resourceType', header: 'Resource Type', cell: ({ row }) => row.original.resourceType || '-', size: 150 },
  { accessorKey: 'resourcePath', header: 'Resource', cell: ({ row }) => row.original.resourcePath || row.original.resourceID || '-', size: 240 },
  { accessorKey: 'ipAddress', header: 'IP Address', cell: ({ row }) => row.original.ipAddress || '-', size: 140 },
  { accessorKey: 'userAgent', header: 'User Agent', cell: ({ row }) => row.original.userAgent || '-', size: 260 },
]

export const ACCESS_GRANT_EVENT_COLUMNS: ColumnDef<AccessEventNode>[] = [occurredAtColumn, ...eventDetailColumns]

export const ACCESS_EVENT_COLUMNS: ColumnDef<AccessEventNode>[] = [
  occurredAtColumn,
  { accessorKey: 'subjectEmail', header: 'Email', cell: ({ row }) => row.original.subjectEmail || '-', size: 220 },
  { accessorKey: 'subjectName', header: 'Name', cell: ({ row }) => row.original.subjectName || '-', size: 160 },
  { accessorKey: 'accessGrant', header: 'Agency', cell: ({ row }) => row.original.accessGrant?.agency || '-', size: 180 },
  ...eventDetailColumns,
]

export const accessEventFilterFields = defineFilterFields<AccessEventWhereInput, typeof AGENCY_FILTER_KEY>()([
  {
    key: 'subjectEmailContainsFold',
    label: 'Email',
    type: 'text',
    icon: Mail,
  },
  {
    key: 'actionIn',
    label: 'Action',
    type: 'multiselect',
    options: enumValuesToOptions(Object.values(AccessEventAccessEventAction)),
    icon: CircleDot,
  },
  {
    key: 'resourceTypeContainsFold',
    label: 'Resource Type',
    type: 'text',
    icon: FileText,
  },
  {
    key: AGENCY_FILTER_KEY,
    label: 'Agency',
    type: 'text',
    icon: Building2,
  },
  {
    key: 'occurredAt',
    label: 'Time',
    type: 'dateRange',
    icon: Calendar,
  },
])

export const mapAccessEventFilterKey = (key: string, value: unknown): AccessEventWhereInput => {
  if (key === AGENCY_FILTER_KEY) return { hasAccessGrantWith: [{ agencyContainsFold: value as string }] }
  return { [key]: value }
}

export const accessEventSearchWhere = (term: string): AccessEventWhereInput => (term ? { or: [{ subjectEmailContainsFold: term }, { subjectNameContainsFold: term }] } : {})
