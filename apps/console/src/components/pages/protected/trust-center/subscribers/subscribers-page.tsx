'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import React, { use, useCallback, useEffect, useId, useMemo, useState } from 'react'
import { DataTable } from '@theopenlane/ui/data-table'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useOrgTablePagination } from '@/hooks/use-org-table-state'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { Input } from '@theopenlane/ui/input'
import { useDebounce } from '@uidotdev/usehooks'
import { LoaderCircle, SearchIcon, Upload } from 'lucide-react'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { useGetTrustCenter } from '@/lib/graphql-hooks/trust-center'
import { useGetAllSubscribers, useDeleteSubscriber, useUpdateSubscriber } from '@/lib/graphql-hooks/subscriber'
import { useAccountRoles } from '@/lib/query-hooks/permissions'
import { canEdit as canEditTrustCenter } from '@/lib/authz/utils'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { SubscriberOrderField, OrderDirection } from '@repo/codegen/src/schema'
import { getSubscriberColumns } from './table/columns'
import { Switch } from '@theopenlane/ui/switch'
import { Label } from '@theopenlane/ui/label'
import { Card, CardContent } from '@theopenlane/ui/cardpanel'
import { useHandleUpdateSetting } from '../branding/helpers/useHandleUpdateSetting'
import Menu from '@/components/shared/menu/menu'
import MenuItem from '@/components/shared/menu/menu-item'
import { DisabledReasonTooltip } from '@/components/shared/disabled-reason-tooltip/disabled-reason-tooltip'
import { trustCenterSubscribersImportRoute } from '@/components/shared/record-import/lib/import-routes'
import { useOpenImport } from '@/components/shared/record-import/lib/use-open-import'

const SUBSCRIBER_ORDER_BY = [{ field: SubscriberOrderField.email, direction: OrderDirection.ASC }]

const SubscribersPage = () => {
  const allowSubscribersId = useId()
  const { setCrumbs } = use(BreadcrumbContext)
  const { successNotification, errorNotification } = useNotification()

  const [searchTerm, setSearchTerm] = useState('')
  const [pagination, setPagination, resetPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.TRUST_CENTER_SUBSCRIBERS)
  const [deleteEmail, setDeleteEmail] = useState<string | null>(null)

  const { data: trustCenterData } = useGetTrustCenter()
  const trustCenterID = trustCenterData?.trustCenters?.edges?.[0]?.node?.id ?? ''
  const trustCenterSetting = trustCenterData?.trustCenters?.edges?.[0]?.node?.setting
  const allowSubscribers = trustCenterSetting?.allowSubscribers !== false

  const { data: tcPermission } = useAccountRoles(ObjectTypes.TRUST_CENTER, trustCenterID)
  const canEdit = canEditTrustCenter(tcPermission?.roles)
  const { updateTrustCenterSetting, isPending: isUpdatingSetting } = useHandleUpdateSetting()
  const openImport = useOpenImport()

  const debouncedSearch = useDebounce(searchTerm, 300)
  const searching = searchTerm !== debouncedSearch

  const where = useMemo(
    () => ({
      trustCenterID,
      ...(debouncedSearch ? { emailContainsFold: debouncedSearch } : {}),
    }),
    [trustCenterID, debouncedSearch],
  )

  const { subscribers, paginationMeta, isLoading } = useGetAllSubscribers({
    where,
    orderBy: SUBSCRIBER_ORDER_BY,
    pagination,
    enabled: !!trustCenterID,
  })

  const { mutateAsync: deleteSubscriber } = useDeleteSubscriber()
  const { mutateAsync: unsubscribe } = useUpdateSubscriber()

  const handleUnsubscribe = useCallback(
    async (email: string) => {
      try {
        await unsubscribe({ email, input: { unsubscribed: true } })
        successNotification({ title: 'Subscriber unsubscribed' })
      } catch (error) {
        errorNotification({ title: 'Error', description: parseErrorMessage(error) })
      }
    },
    [unsubscribe, successNotification, errorNotification],
  )

  const handleDelete = async () => {
    if (!deleteEmail) {
      return
    }

    try {
      await deleteSubscriber({ deleteSubscriberEmail: deleteEmail })
      successNotification({ title: 'Subscriber removed' })
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    } finally {
      setDeleteEmail(null)
    }
  }

  const columns = useMemo(() => getSubscriberColumns({ canEdit, onUnsubscribe: handleUnsubscribe, onDelete: setDeleteEmail }), [canEdit, handleUnsubscribe, setDeleteEmail])

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Trust Center', href: '/trust-center/overview' },
      { label: 'Subscribers', href: '/trust-center/subscribers' },
    ])
  }, [setCrumbs])

  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
    resetPagination()
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Subscribers</h2>
      </div>

      <Card className="mb-4">
        <CardContent className="pt-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Label htmlFor={allowSubscribersId} className="text-sm font-medium">
                Allow new subscribers
              </Label>
              <p className="mt-1 text-sm text-muted-foreground">When enabled, visitors can subscribe from your trust center to receive update emails.</p>
            </div>
            <Switch
              id={allowSubscribersId}
              checked={allowSubscribers}
              onCheckedChange={(checked) => {
                if (!trustCenterSetting?.id) return
                updateTrustCenterSetting({
                  id: trustCenterSetting.id,
                  input: { allowSubscribers: checked },
                })
              }}
              disabled={isUpdatingSetting || !trustCenterSetting?.id || !canEdit}
            />
          </div>
        </CardContent>
      </Card>

      <TableEmptyStateProvider noun="subscriber" searchTerm={searchTerm} onSearchChange={handleSearchChange}>
        <div className="flex items-center gap-2 my-2">
          <div className="grow flex flex-row items-center gap-2">
            <Input
              icon={searching ? <LoaderCircle className="animate-spin" size={16} /> : <SearchIcon size={16} />}
              placeholder="Search"
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              variant="searchTable"
            />
          </div>
          {canEdit && trustCenterID && (
            <Menu
              closeOnSelect={true}
              content={(close) => (
                <DisabledReasonTooltip side="left" reason={allowSubscribers ? undefined : 'Turn on Allow new subscribers to import subscribers.'}>
                  <MenuItem
                    icon={<Upload size={16} strokeWidth={2} />}
                    disabled={!allowSubscribers}
                    onSelect={() => {
                      close()
                      openImport(trustCenterSubscribersImportRoute(trustCenterID))
                    }}
                  >
                    Bulk Upload
                  </MenuItem>
                </DisabledReasonTooltip>
              )}
            />
          )}
        </div>

        <DataTable
          columns={columns}
          data={subscribers}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          loading={isLoading}
          tableKey={TableKeyEnum.TRUST_CENTER_SUBSCRIBERS}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>

      <ConfirmationDialog
        open={Boolean(deleteEmail)}
        onOpenChange={(open) => !open && setDeleteEmail(null)}
        onConfirm={handleDelete}
        title="Remove subscriber"
        description="This will permanently remove this subscriber. They will no longer receive trust center update emails."
      />
    </div>
  )
}

export default SubscribersPage
