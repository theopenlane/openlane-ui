'use client'

import { useMemo, useState } from 'react'
import { useSession } from 'next-auth/react'
import { OauthGrantOrderField, OrderDirection, type OauthGrantWhereInput } from '@repo/codegen/src/schema'
import { DataTable } from '@theopenlane/ui/data-table'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import RequiredSubscription from '@/components/pages/protected/subscription/required-subscription'
import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { TableFilter } from '@/components/shared/table-filter/table-filter'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { canEdit } from '@/lib/authz/utils'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { useOauthGrantsWithFilter } from '@/lib/graphql-hooks/oauth-grant'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { useModuleAccess } from '@/lib/subscription-plan/hooks/use-module-access'
import { PlanEnum } from '@/lib/subscription-plan/plan-enum'
import { useSSOAuthorizeResultNotification } from '../hooks/use-sso-authorize-result'
import { getConnectedAppsColumns } from './connected-apps-columns'
import { useGrantSSOContext } from './grant-sso'
import { CONNECTED_APPS_FILTER_FIELDS, CONNECTED_APPS_SORT_FIELDS } from './connected-apps-config'

const TABLE_KEY = TableKeyEnum.OAUTH_GRANT

const ConnectedAppsTableContent: React.FC = () => {
  const { data: session } = useSession()
  const { data: permission } = useOrganizationRoles()
  const canManageOrganization = canEdit(permission?.roles, session)
  const [filters, setFilters] = useState<OauthGrantWhereInput | null>(null)
  const [orderBy, setOrderBy] = useOrgTableSort(TABLE_KEY, OauthGrantOrderField, [{ field: OauthGrantOrderField.created_at, direction: OrderDirection.DESC }])
  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TABLE_KEY, {
    restorePage: { where: filters, orderBy, ready: !!filters },
  })

  const { data, oauthGrantsNodes, isFetching, isPending, error } = useOauthGrantsWithFilter({
    where: filters ?? undefined,
    orderBy: orderBy.length > 0 ? orderBy : undefined,
    pagination,
    enabled: !!filters,
  })

  useSSOAuthorizeResultNotification('App')
  useQueryErrorNotification({ error, description: 'Failed to load connected apps' })

  const { authorMaps } = useAuthorMaps(oauthGrantsNodes.map((grant) => grant.installedByUserID))
  const ssoContext = useGrantSSOContext()
  const columns = useMemo(() => getConnectedAppsColumns({ authorMaps, canManageOrganization, ssoContext }), [authorMaps, canManageOrganization, ssoContext])

  return (
    <TableEmptyStateProvider noun="connected app">
      <div className="my-2 flex items-center justify-end gap-2">
        <TableFilter filterFields={CONNECTED_APPS_FILTER_FIELDS} onFilterChange={setFilters} pageKey={TABLE_KEY} />
      </div>
      <DataTable
        columns={columns}
        data={oauthGrantsNodes}
        loading={isPending}
        sorting={orderBy}
        sortFields={CONNECTED_APPS_SORT_FIELDS}
        onSortChange={setOrderBy}
        pagination={pagination}
        onPaginationChange={setPagination}
        paginationMeta={{ totalCount: data?.oauthGrants?.totalCount ?? 0, pageInfo: data?.oauthGrants?.pageInfo, isLoading: isFetching }}
        tableKey={TABLE_KEY}
        noDataMarkup={<TableEmptyState fallback="No connected apps yet. Apps you approve show up here." />}
      />
    </TableEmptyStateProvider>
  )
}

export const ConnectedAppsTable: React.FC = () => {
  const { hasModule, isLoading } = useModuleAccess()

  if (isLoading) return null
  return hasModule(PlanEnum.MCP_ADDON) ? <ConnectedAppsTableContent /> : <RequiredSubscription module={PlanEnum.MCP_ADDON} />
}
