'use client'

import { OrderDirection, OauthGrantOrderField, type OauthGrantWhereInput } from '@repo/codegen/src/schema'
import { DataTable, TruncatedCell } from '@repo/ui/data-table'
import { Badge } from '@repo/ui/badge'
import { type ColumnDef, type VisibilityState } from '@repo/ui/table-types'
import { TableKeyEnum } from '@repo/ui/table-key'
import { useMemo, useState } from 'react'
import { useDebounce } from '@uidotdev/usehooks'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { useOauthGrantsWithFilter, type OauthGrantsNodeNonNull } from '@/lib/graphql-hooks/oauth-grant'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { formatDate, formatTimeSince } from '@/utils/date'
import { OAUTH_ACCESS_LEVEL_LABELS, OAUTH_GRANT_KIND_LABELS } from '@/components/shared/enum-mapper/tokens-enum'
import { OAUTH_GRANT_SORT_FIELDS } from '@/components/pages/protected/developers/table/table-config'
import { OauthGrantAction } from '@/components/pages/protected/developers/actions/oauth-grant-actions'
import { useSSOAuthorizeResultNotification } from '@/components/pages/protected/developers/hooks/sso'
import { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu'
import ConnectedAppsTableToolbar from '@/components/pages/protected/developers/table/connected-apps-table-toolbar'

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
    accessorKey: 'createdAt',
    header: 'Connected',
    size: 80,
    cell: ({ row }) => (row.original.createdAt ? formatDate(row.original.createdAt) : '-'),
  },
  {
    accessorKey: 'revokedAt',
    header: 'Revoked',
    size: 80,
    cell: ({ row }) => (row.original.revokedAt ? formatDate(row.original.revokedAt) : '-'),
  },
  {
    accessorKey: 'revokedReason',
    header: 'Revoked reason',
    size: 120,
    cell: ({ row }) => <TruncatedCell>{row.original.revokedReason || '-'}</TruncatedCell>,
  },
  {
    accessorKey: 'clientURI',
    header: 'Website',
    size: 120,
    cell: ({ row }) => <TruncatedCell>{row.original.clientURI || '-'}</TruncatedCell>,
  },
  {
    id: 'actions',
    header: '',
    size: 40,
    cell: ({ row }) => <OauthGrantAction grant={row.original} />,
  },
]

const mappedColumns = columns
  .filter((column): column is { accessorKey: string; header: string } => 'accessorKey' in column && typeof column.accessorKey === 'string' && 'header' in column && typeof column.header === 'string')
  .map((column) => ({ accessorKey: column.accessorKey, header: column.header }))

const defaultVisibility: VisibilityState = {
  revokedAt: false,
  revokedReason: false,
  clientURI: false,
}

export const ConnectedAppsTable = () => {
  const tableKey = TableKeyEnum.OAUTH_GRANT
  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, tableKey)
  const [orderBy, setOrderBy] = useOrgTableSort(tableKey, OauthGrantOrderField, [
    {
      field: OauthGrantOrderField.created_at,
      direction: OrderDirection.DESC,
    },
  ])
  const [filters, setFilters] = useState<OauthGrantWhereInput | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const debouncedSearch = useDebounce(searchTerm, 300)
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(tableKey, defaultVisibility))

  const whereFilter = useMemo(() => {
    const base: OauthGrantWhereInput = { ...filters }

    if (debouncedSearch) {
      base.and = [...(base.and || []), { clientNameContainsFold: debouncedSearch }]
    }

    return base
  }, [filters, debouncedSearch])

  useSSOAuthorizeResultNotification()

  const { data, oauthGrantsNodes, error, isLoading, isFetching } = useOauthGrantsWithFilter({
    where: whereFilter,
    orderBy: orderBy.length > 0 ? orderBy : undefined,
    pagination,
    enabled: filters !== null,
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
    <>
      <ConnectedAppsTableToolbar
        searching={isFetching && !!debouncedSearch}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        setFilters={setFilters}
        columnVisibility={columnVisibility}
        setColumnVisibility={setColumnVisibility}
        mappedColumns={mappedColumns}
      />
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
        columnVisibility={columnVisibility}
        setColumnVisibility={setColumnVisibility}
        tableKey={tableKey}
      />
    </>
  )
}
