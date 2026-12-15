'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import {
  type GetApiTokensQuery,
  type GetApiTokensQueryVariables,
  type GetPersonalAccessTokensQuery,
  type GetPersonalAccessTokensQueryVariables,
  OrderDirection,
  PersonalAccessTokenOrderField,
} from '@repo/codegen/src/schema'
import { DataTable, TruncatedCell } from '@theopenlane/ui/data-table'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { Button } from '@theopenlane/ui/button'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { Callout } from '@/components/shared/callout/callout'
import { TriangleAlert } from 'lucide-react'
import { type ColumnDef } from '@theopenlane/ui/table-types'
import { usePathname } from 'next/navigation'
import { useGetApiTokens, useGetPersonalAccessTokens } from '@/lib/graphql-hooks/tokens'
import TokensTableToolbar from '@/components/pages/protected/developers/table/personal-access-tokens-table-toolbar.tsx'
import { useMemo, useState } from 'react'
import { TokenAction } from '@/components/pages/protected/developers/actions/pat-actions.tsx'
import { TOKEN_SORT_FIELDS } from '@/components/pages/protected/developers/table/table-config.ts'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { formatDate, formatTimeSince } from '@/utils/date'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import PersonalApiKeyDialog, { type EditTokenData } from '@/components/pages/protected/developers/personal-access-token-crud-slideout'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { canEdit } from '@/lib/authz/utils'
import { useSession } from 'next-auth/react'
import { useSSOAuthorizeResultNotification } from '@/components/pages/protected/developers/hooks/use-sso-authorize-result'
import { ScopesCell } from './scopes-cell'

type TokenNode = {
  id: string
  name: string
  description?: string
  expiresAt: string | null
  organizations?: { id: string; name: string }[]
  scopes?: string[]
  ssoAuthorizations?: Record<string, string> | null
}

const EXCESSIVE_SCOPE_COUNT = 20

const TokenScopesCell = ({ token }: { token: TokenNode }) => {
  const [isEditOpen, setIsEditOpen] = useState(false)
  const scopes = token.scopes ?? []
  const elevatedScopeCount = scopes.filter((s) => s.endsWith(':write') || s.endsWith(':delete')).length

  const editTokenData: EditTokenData = {
    id: token.id,
    name: token.name,
    description: token.description,
    expiresAt: token.expiresAt,
    authorizedOrganizations: token.organizations,
    scopes: token.scopes,
  }

  return (
    <>
      <ScopesCell
        scopes={scopes}
        renderNotice={(closeDialog) =>
          elevatedScopeCount > EXCESSIVE_SCOPE_COUNT && (
            <Callout variant="warning" compact title="Excessive permissions">
              <span>
                This token has {elevatedScopeCount} write and delete scopes — consider reducing it to only the permissions it needs.{' '}
                <Button
                  variant="transparent"
                  size="sm"
                  className="text-amber-700 dark:text-amber-400 underline underline-offset-2 font-normal px-0"
                  onClick={() => {
                    closeDialog()
                    setIsEditOpen(true)
                  }}
                >
                  Edit scopes
                </Button>
              </span>
            </Callout>
          )
        }
      />
      <PersonalApiKeyDialog editToken={editTokenData} open={isEditOpen} onOpenChange={setIsEditOpen} />
    </>
  )
}

export const PersonalAccessTokenTable = () => {
  const path = usePathname()
  const isApiTokenPage = path.includes('/api-tokens')
  const { data: permission } = useOrganizationRoles()
  const { data: session } = useSession()
  const canManageApiToken = !isApiTokenPage || canEdit(permission?.roles, session)
  const tableKey = isApiTokenPage ? TableKeyEnum.API_TOKEN : TableKeyEnum.PERSONAL_ACCESS_TOKEN
  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, tableKey)

  type CommonWhereType = GetPersonalAccessTokensQueryVariables['where'] | GetApiTokensQueryVariables['where']

  const [filters, setFilters] = useState<CommonWhereType | null>(null)
  const [orderBy, setOrderBy] = useOrgTableSort(tableKey, PersonalAccessTokenOrderField, [
    {
      field: PersonalAccessTokenOrderField.created_at,
      direction: OrderDirection.DESC,
    },
  ])

  const whereFilter = useMemo(() => {
    return { ...filters } as CommonWhereType
  }, [filters])

  const orderByFilter = useMemo(() => {
    return orderBy.length > 0 ? orderBy : undefined
  }, [orderBy])

  useSSOAuthorizeResultNotification('Token')

  const {
    data: orgTokensResponse,
    error: apiTokensError,
    isFetching: isFetchingApiTokens,
    isLoading: isLoadingApiTokens,
  } = useGetApiTokens({
    where: whereFilter,
    orderBy: orderByFilter as GetApiTokensQueryVariables['orderBy'],
    pagination,
    enabled: !!filters && isApiTokenPage,
  })

  const {
    data: personalTokensResponse,
    error: personalTokensError,
    isFetching: isFetchingPersonalAccessTokens,
    isLoading: isLoadingPersonalAccessTokens,
  } = useGetPersonalAccessTokens({
    where: whereFilter,
    orderBy: orderByFilter as GetPersonalAccessTokensQueryVariables['orderBy'],
    pagination,
    enabled: !!filters && !isApiTokenPage,
  })

  const data = isApiTokenPage ? orgTokensResponse : personalTokensResponse
  const isLoadingActive = isApiTokenPage ? isLoadingApiTokens : isLoadingPersonalAccessTokens
  const isFetchingActive = isApiTokenPage ? isFetchingApiTokens : isFetchingPersonalAccessTokens
  const isFetching = isLoadingActive || isFetchingActive
  useQueryErrorNotification({ error: apiTokensError ?? personalTokensError, description: 'Failed to load tokens' })

  const paginationMeta = useMemo(() => {
    const source = isApiTokenPage ? (data as GetApiTokensQuery)?.apiTokens : (data as GetPersonalAccessTokensQuery)?.personalAccessTokens

    return {
      totalCount: source?.totalCount ?? 0,
      pageInfo: source?.pageInfo,
      isLoading: isFetching,
    }
  }, [data, isApiTokenPage, isFetching])

  const tokens: TokenNode[] = isApiTokenPage
    ? (data as GetApiTokensQuery)?.apiTokens?.edges
        ?.map((edge) => edge?.node)
        .filter((node): node is NonNullable<typeof node> => !!node && !!node.id)
        .map((node) => ({
          id: node.id,
          name: node.name || 'Unnamed Token',
          description: node.description ?? undefined,
          expiresAt: node.expiresAt ?? null,
          lastUsedAt: node.lastUsedAt,
          scopes: node.scopes ?? [],
          ssoAuthorizations: node.ssoAuthorizations || null,
        })) || []
    : (data as GetPersonalAccessTokensQuery)?.personalAccessTokens?.edges
        ?.map((edge) => edge?.node)
        .filter((node): node is NonNullable<typeof node> => !!node && !!node.id)
        .map((node) => ({
          id: node.id,
          name: node.name ?? '',
          description: node.description ?? undefined,
          expiresAt: node.expiresAt ?? null,
          lastUsedAt: node.lastUsedAt,
          organizations: node.organizations?.edges?.map((orgEdge) => orgEdge?.node).filter((org): org is { id: string; name: string } => !!org && !!org.id && !!org.name) || [],
          ssoAuthorizations: node.ssoAuthorizations || null,
        })) || []

  const columns: ColumnDef<TokenNode>[] = [
    {
      accessorKey: 'name',
      header: 'Name',
      size: 60,
    },
    {
      accessorKey: 'description',
      header: 'Description',
      cell: ({ cell }) => <TruncatedCell>{(cell.getValue() as string) || '-'}</TruncatedCell>,
    },
    isApiTokenPage
      ? {
          accessorKey: 'scopes',
          size: 180,
          header: 'Scopes',
          cell: ({ row }) => {
            if (!row.original.scopes?.length) return '-'
            return <TokenScopesCell token={row.original} />
          },
        }
      : {
          accessorKey: 'organizations',
          header: 'Organization(s)',
          cell: ({ cell }) => {
            const value = cell.getValue() as { id: string; name: string }[]
            return value?.length ? value.map((org) => org.name).join(', ') : '-'
          },
        },

    {
      accessorKey: 'expiresAt',
      header: 'Expires',
      size: 80,
      cell: ({ cell }) => {
        const value = cell.getValue() as string | null
        if (!value) {
          return (
            <span className="flex items-center gap-1.5">
              No Expiration
              <SystemTooltip
                icon={<TriangleAlert className="h-3.5 w-3.5 text-amber-500 shrink-0" />}
                content="Tokens should have an expiration date and be rotated regularly to reduce security risk"
                side="top"
              />
            </span>
          )
        }
        const isExpired = new Date(value) < new Date()
        if (isExpired) {
          return <SystemTooltip icon={<span className="text-red-500 font-medium whitespace-nowrap cursor-default">❗ Expired</span>} content={`Expired on ${formatDate(value)}`} side="top" />
        }
        return formatDate(value)
      },
    },
    {
      accessorKey: 'lastUsedAt',
      header: 'Last used',
      size: 80,
      cell: ({ cell }) => {
        const value = cell.getValue() as string
        if (!value) return <span className="text-muted-foreground">Never used</span>
        return formatTimeSince(value)
      },
    },
    ...(canManageApiToken
      ? [
          {
            id: 'actions',
            header: '',
            size: 80,
            cell: ({ row }: { row: { original: TokenNode } }) => (
              <TokenAction
                tokenId={row.original.id}
                tokenName={row.original.name}
                tokenSsoAuthorizations={row.original.ssoAuthorizations}
                tokenDescription={row.original.description}
                tokenExpiresAt={row.original.expiresAt}
                tokenAuthorizedOrganizations={row.original.organizations}
                tokenScopes={row.original.scopes ?? []}
              />
            ),
          } satisfies ColumnDef<TokenNode>,
        ]
      : []),
  ]

  return (
    <>
      <TableEmptyStateProvider noun="token">
        <TokensTableToolbar onFilterChange={setFilters} />
        <DataTable
          sorting={orderBy}
          loading={isFetching}
          columns={columns}
          data={tokens}
          sortFields={TOKEN_SORT_FIELDS}
          onSortChange={setOrderBy}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          tableKey={tableKey}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </>
  )
}
