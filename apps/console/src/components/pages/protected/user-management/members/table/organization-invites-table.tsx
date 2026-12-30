'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { type InviteInviteStatus, InviteOrderField, type InviteRole, type InviteWhereInput, OrderDirection } from '@repo/codegen/src/schema'
import { DataTable } from '@theopenlane/ui/data-table'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { useGetInvites } from '@/lib/graphql-hooks/organization'
import { InvitesColumns } from '@/components/pages/protected/user-management/members/table/columns.tsx'
import OrganizationInvitesTableToolbar from '@/components/pages/protected/user-management/members/table/organization-invites-table-toolbar.tsx'
import { useCallback, useMemo, useState } from 'react'
import { useDebounce } from '@uidotdev/usehooks'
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
  const [pagination, setPagination, resetPagination] = useOrgTablePagination(DEFAULT_PAGINATION, tableKey)
  const [searchTerm, setSearchTerm] = useState('')
  const recipientSearch = useDebounce(searchTerm.trim(), 300)
  const { columns } = InvitesColumns({ closed })
  const [orderBy, setOrderBy] = useOrgTableSort(tableKey, InviteOrderField, [
    {
      field: InviteOrderField.created_at,
      direction: OrderDirection.DESC,
    },
  ])

  const handleFilterChange = useCallback(
    (nextFilters: InviteWhereInput) => {
      setFilters(nextFilters)
      resetPagination()
    },
    [resetPagination],
  )

  const handleSearchChange = useCallback(
    (nextSearchTerm: string) => {
      setSearchTerm(nextSearchTerm)
      resetPagination()
    },
    [resetPagination],
  )

  const whereFilter = useMemo(() => {
    const statusFilter: InviteWhereInput = closed ? { statusNotIn: PENDING_INVITE_STATUSES } : { statusIn: PENDING_INVITE_STATUSES }
    const hasFilters = !!filters && Object.keys(filters).length > 0

    return { and: [statusFilter, ...(hasFilters ? [filters] : []), ...(recipientSearch ? [{ recipientContainsFold: recipientSearch }] : [])] }
  }, [filters, closed, recipientSearch])

  const orderByFilter = useMemo(() => {
    return orderBy || undefined
  }, [orderBy])

  const { data, error, isLoading, isFetching } = useGetInvites({ where: whereFilter, orderBy: orderByFilter, pagination, enabled: !!filters })

  useQueryErrorNotification({ error, description: 'Failed to load invites' })

  const invites: InviteNode[] = data?.invites.edges?.filter((edge) => edge !== null && edge.node !== null).map((edge) => edge?.node as InviteNode) || []

  return (
    <>
      <TableEmptyStateProvider noun="invite" searchTerm={searchTerm} onSearchChange={handleSearchChange}>
        <OrganizationInvitesTableToolbar
          filterFields={closed ? INVITE_HISTORY_FILTER_FIELDS : PENDING_INVITES_FILTER_FIELDS}
          tableKey={tableKey}
          onFilterChange={handleFilterChange}
          searchTerm={searchTerm}
          onSearchChange={handleSearchChange}
          isSearching={!!searchTerm.trim() && isFetching}
        />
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
          getRowId={(invite) => invite.id}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </>
  )
}
