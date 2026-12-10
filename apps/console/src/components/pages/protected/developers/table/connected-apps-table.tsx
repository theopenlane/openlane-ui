'use client'

import { OrderDirection, OauthGrantOrderField } from '@repo/codegen/src/schema'
import { DataTable, TruncatedCell } from '@repo/ui/data-table'
import { Badge } from '@repo/ui/badge'
import { type ColumnDef } from '@repo/ui/table-types'
import { TableKeyEnum } from '@repo/ui/table-key'
import { useMemo } from 'react'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { useOauthGrantsWithFilter, type OauthGrantsNodeNonNull } from '@/lib/graphql-hooks/oauth-grant'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { formatTimeSince } from '@/utils/date'
import { OAUTH_ACCESS_LEVEL_LABELS, OAUTH_GRANT_KIND_LABELS } from '@/components/shared/enum-mapper/tokens-enum'
import { OAUTH_GRANT_SORT_FIELDS } from '@/components/pages/protected/developers/table/table-config'
import { OauthGrantAction } from '@/components/pages/protected/developers/actions/oauth-grant-actions'
import { useSSOAuthorizeResultNotification } from '@/components/pages/protected/developers/hooks/sso'

const columns: ColumnDef<OauthGrantsNodeNonNull>[] = [
  {
    accessorKey: 'clientName',
    header: 'App',
    size: 80,
    cell: ({ row }) => row.original.clientName || row.original.clientID,
  },
  {
    accessorKey: 'kind',
    header: 'Type',
    size: 60,
    cell: ({ row }) => OAUTH_GRANT_KIND_LABELS[row.original.kind],
  },
  {
    accessorKey: 'accessLevel',
    header: 'Access',
    size: 60,
    cell: ({ row }) => (row.original.accessLevel ? OAUTH_ACCESS_LEVEL_LABELS[row.original.accessLevel] : '-'),
  },
  {
    accessorKey: 'scopes',
    header: 'Scopes',
    size: 160,
    cell: ({ row }) => <TruncatedCell>{row.original.scopes?.join(', ') || '-'}</TruncatedCell>,
  },
  {
    accessorKey: 'isActive',
    header: 'Status',
    size: 60,
    cell: ({ row }) => (row.original.isActive ? <Badge variant="green">Active</Badge> : <Badge variant="red">Revoked</Badge>),
  },
  {
    accessorKey: 'lastUsedAt',
    header: 'Last used',
    size: 80,
    cell: ({ row }) => (row.original.lastUsedAt ? formatTimeSince(row.original.lastUsedAt) : <span className="text-muted-foreground">Never used</span>),
  },
  {
    id: 'actions',
    header: '',
    size: 40,
    cell: ({ row }) => <OauthGrantAction grant={row.original} />,
  },
]

export const ConnectedAppsTable = () => {
  const tableKey = TableKeyEnum.OAUTH_GRANT
  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, tableKey)
  const [orderBy, setOrderBy] = useOrgTableSort(tableKey, OauthGrantOrderField, [
    {
      field: OauthGrantOrderField.created_at,
      direction: OrderDirection.DESC,
    },
  ])

  useSSOAuthorizeResultNotification()

  const { data, oauthGrantsNodes, error, isLoading, isFetching } = useOauthGrantsWithFilter({
    orderBy: orderBy.length > 0 ? orderBy : undefined,
    pagination,
  })

  useQueryErrorNotification({ error, description: 'Failed to load connected apps' })

  const paginationMeta = useMemo(
    () => ({
      totalCount: data?.oauthGrants?.totalCount ?? 0,
      pageInfo: data?.oauthGrants?.pageInfo,
      isLoading: isLoading || isFetching,
    }),
    [data, isLoading, isFetching],
  )

  return (
    <DataTable
      sorting={orderBy}
      loading={isLoading || isFetching}
      columns={columns}
      data={oauthGrantsNodes}
      sortFields={OAUTH_GRANT_SORT_FIELDS}
      onSortChange={setOrderBy}
      pagination={pagination}
      onPaginationChange={setPagination}
      paginationMeta={paginationMeta}
      tableKey={tableKey}
    />
  )
}
