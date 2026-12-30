'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { type InviteInviteStatus, InviteOrderField, type InviteRole, type InviteWhereInput, OrderDirection } from '@repo/codegen/src/schema'
import { DataTable } from '@theopenlane/ui/data-table'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { useGetInvites } from '@/lib/graphql-hooks/organization'
import { InvitesColumns } from '@/components/pages/protected/user-management/members/table/columns.tsx'
import OrganizationInvitesTableToolbar from '@/components/pages/protected/user-management/members/table/organization-invites-table-toolbar.tsx'
import { useMemo, useState } from 'react'
import {
  INVITE_HISTORY_FILTER_FIELDS,
  INVITE_HISTORY_SORT_FIELDS,
  PENDING_INVITE_STATUSES,
  PENDING_INVITES_FILTER_FIELDS,
  PENDING_INVITES_SORT_FIELDS,
} from '@/components/pages/protected/user-management/members/table/table-config.ts'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { TableKeyEnum } from '@theopenlane/ui/table-key'

type InviteNode = {
  __typename?: 'Invite' | undefined
  id: string
  recipient: string
  status: InviteInviteStatus
  createdAt?: string
  role: InviteRole
  sendAttempts?: number
  joinRequest?: boolean | null
}

type OrganizationInvitesTableProps = {
  closed?: boolean
}

export const OrganizationInvitesTable = ({ closed = false }: OrganizationInvitesTableProps) => {
  const [filters, setFilters] = useState<InviteWhereInput | null>(null)
  const tableKey = closed ? TableKeyEnum.ORG_INVITE_HISTORY : TableKeyEnum.ORG_INVITE
  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, tableKey)
  const { columns } = InvitesColumns({ closed })
  const [orderBy, setOrderBy] = useOrgTableSort(tableKey, InviteOrderField, [
    {
      field: InviteOrderField.created_at,
      direction: OrderDirection.DESC,
    },
  ])

  const whereFilter = useMemo(() => {
    const statusFilter: InviteWhereInput = closed ? { statusNotIn: PENDING_INVITE_STATUSES } : { statusIn: PENDING_INVITE_STATUSES }
    const hasFilters = !!filters && Object.keys(filters).length > 0

    return hasFilters ? { and: [filters, statusFilter] } : statusFilter
  }, [filters, closed])

  const orderByFilter = useMemo(() => {
    return orderBy || undefined
  }, [orderBy])

  const { data, isLoading, isFetching } = useGetInvites({ where: whereFilter, orderBy: orderByFilter, pagination, enabled: !!filters })

  const invites: InviteNode[] = data?.invites.edges?.filter((edge) => edge !== null && edge.node !== null).map((edge) => edge?.node as InviteNode) || []

  return (
    <>
      <TableEmptyStateProvider noun="invite">
        <OrganizationInvitesTableToolbar filterFields={closed ? INVITE_HISTORY_FILTER_FIELDS : PENDING_INVITES_FILTER_FIELDS} tableKey={tableKey} onFilterChange={setFilters} />
        <DataTable
          loading={isLoading}
          sortFields={closed ? INVITE_HISTORY_SORT_FIELDS : PENDING_INVITES_SORT_FIELDS}
          sorting={orderBy}
          onSortChange={setOrderBy}
          columns={columns}
          data={invites}
          pagination={pagination}
          onPaginationChange={(pagination: TPagination) => setPagination(pagination)}
          paginationMeta={{ totalCount: data?.invites.totalCount, pageInfo: data?.invites?.pageInfo, isLoading: isFetching }}
          tableKey={tableKey}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </>
  )
}
