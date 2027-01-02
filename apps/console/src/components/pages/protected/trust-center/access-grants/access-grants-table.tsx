'use client'

import React, { useMemo, useState } from 'react'
import { type ColumnDef, type VisibilityState } from '@theopenlane/ui/table-types'
import { DataTable } from '@theopenlane/ui/data-table'
import { CheckCheck, FileText, ScrollText, ShieldOff } from 'lucide-react'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { useAsyncCommandSearch } from '@theopenlane/ui/use-async-command-search'
import { useOrgTablePagination } from '@/hooks/use-org-table-state'
import { useStorageSearch } from '@/hooks/useStorageSearch'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useNotification } from '@/hooks/useNotification'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { createRowActionsColumn } from '@/components/shared/crud-base/columns/row-actions-column'
import { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu'
import { whereGenerator } from '@/components/shared/table-filter/where-generator'
import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { AccessGrantOrderField, OrderDirection, type AccessGrantWhereInput } from '@repo/codegen/src/schema'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { type AccessGrantNode, useApproveAccessGrant, useGetAccessGrants, useRevokeAccessGrant } from '@/lib/graphql-hooks/access-grant'
import { useCanViewAccessEvents } from '@/lib/authz/use-can-view-access-events'
import { canApproveGrant, canRevokeGrant } from './access-grant-status'
import { AccessGrantDocumentsDialog } from './access-grant-documents-dialog'
import { AccessGrantDetailsDialog } from './access-grant-details-dialog'
import { AccessGrantsTableToolbar } from './access-grants-table-toolbar'
import { ACCESS_GRANT_COLUMNS, ACCESS_GRANT_DEFAULT_VISIBILITY, accessGrantSearchWhere, mapAccessGrantFilterKey } from './table-config'

const ACCESS_GRANT_ORDER = [{ field: AccessGrantOrderField.created_at, direction: OrderDirection.DESC }]

const AccessGrantsTable = ({ canEdit }: { canEdit: boolean }) => {
  const { canViewAccessEvents } = useCanViewAccessEvents()
  const [searchTerm, setSearchTerm] = useStorageSearch(ObjectTypes.ACCESS_GRANT)
  const { searchText, setSearchText, debouncedTerm, getIsSearching } = useAsyncCommandSearch({ controlled: { value: searchTerm, onValueChange: setSearchTerm } })
  const [filters, setFilters] = useState<AccessGrantWhereInput | null>(null)
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.TRUST_CENTER_ACCESS_GRANTS, ACCESS_GRANT_DEFAULT_VISIBILITY))
  const where = useMemo<AccessGrantWhereInput>(
    () => ({ ...accessGrantSearchWhere(debouncedTerm), ...whereGenerator<AccessGrantWhereInput>(filters, mapAccessGrantFilterKey) }),
    [debouncedTerm, filters],
  )
  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.TRUST_CENTER_ACCESS_GRANTS, {
    restorePage: { where: { search: debouncedTerm, filters }, orderBy: ACCESS_GRANT_ORDER, ready: filters !== null },
  })
  const [editingGrant, setEditingGrant] = useState<AccessGrantNode | null>(null)
  const [revokingGrant, setRevokingGrant] = useState<AccessGrantNode | null>(null)
  const [detailsGrant, setDetailsGrant] = useState<AccessGrantNode | null>(null)
  const { successNotification, errorNotification } = useNotification()
  const { grants, paginationMeta, isPending, isPlaceholderData, error } = useGetAccessGrants({ where, pagination, orderBy: ACCESS_GRANT_ORDER, enabled: filters !== null })
  useQueryErrorNotification({ error, description: 'Failed to load document access' })
  const { mutateAsync: approveGrant, isPending: isApproving } = useApproveAccessGrant()
  const { mutateAsync: revokeGrant } = useRevokeAccessGrant()

  const columns = useMemo<ColumnDef<AccessGrantNode>[]>(() => {
    const handleApprove = async (grant: AccessGrantNode) => {
      if (!canApproveGrant(grant)) {
        errorNotification({ title: 'Approve Failed', description: `Access for ${grant.email} has expired.` })
        return
      }

      try {
        await approveGrant({ approveAccessGrantId: grant.id })
        successNotification({ title: 'Access Approved', description: `Access for ${grant.email} has been approved.` })
      } catch (error) {
        errorNotification({ title: 'Approve Failed', description: parseErrorMessage(error) })
      }
    }

    return [
      ...ACCESS_GRANT_COLUMNS,
      createRowActionsColumn<AccessGrantNode>({
        label: 'Document access actions',
        actions: [
          { label: 'Approve', icon: <CheckCheck size={16} />, onClick: (grant) => void handleApprove(grant), disabled: isApproving, hidden: (grant) => !canEdit || !canApproveGrant(grant) },
          { label: 'Documents', icon: <FileText size={16} />, onClick: setEditingGrant, hidden: !canEdit },
          { label: canViewAccessEvents ? 'Details and Events' : 'Details', icon: <ScrollText size={16} />, onClick: setDetailsGrant },
          { label: 'Revoke', icon: <ShieldOff size={16} />, onClick: setRevokingGrant, hidden: (grant) => !canEdit || !canRevokeGrant(grant) },
        ],
      }),
    ]
  }, [approveGrant, canEdit, canViewAccessEvents, errorNotification, isApproving, successNotification])

  const handleRevoke = async () => {
    const grant = revokingGrant
    if (!grant) return
    setRevokingGrant(null)

    try {
      await revokeGrant({ revokeAccessGrantId: grant.id })
      successNotification({ title: 'Access Revoked', description: `Access for ${grant.email} has been revoked.` })
    } catch (error) {
      errorNotification({ title: 'Revoke Failed', description: parseErrorMessage(error) })
    }
  }

  return (
    <div className="min-w-0">
      <ConfirmationDialog
        open={!!revokingGrant}
        onOpenChange={(open) => !open && setRevokingGrant(null)}
        onConfirm={handleRevoke}
        title="Revoke document access?"
        description={
          <>
            <b>{revokingGrant?.email}</b> will lose access to protected documents immediately. Access can be approved again later.
          </>
        }
        confirmationText="Revoke access"
      />
      {editingGrant && <AccessGrantDocumentsDialog grant={editingGrant} onClose={() => setEditingGrant(null)} />}
      {detailsGrant && <AccessGrantDetailsDialog grant={detailsGrant} onClose={() => setDetailsGrant(null)} />}
      <TableEmptyStateProvider noun="document access record" searchTerm={searchText} onSearchChange={setSearchText}>
        <AccessGrantsTableToolbar
          searching={getIsSearching(isPlaceholderData)}
          searchText={searchText}
          onSearchChange={setSearchText}
          columnVisibility={columnVisibility}
          setColumnVisibility={setColumnVisibility}
          onFilterChange={setFilters}
        />
        <DataTable
          columns={columns}
          data={isPlaceholderData ? [] : grants}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          loading={isPending || isPlaceholderData}
          columnVisibility={columnVisibility}
          tableKey={TableKeyEnum.TRUST_CENTER_ACCESS_GRANTS}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </div>
  )
}

export default AccessGrantsTable
