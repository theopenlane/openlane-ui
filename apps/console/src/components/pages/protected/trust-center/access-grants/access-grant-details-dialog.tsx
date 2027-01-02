'use client'

import React, { useMemo } from 'react'
import { Download } from 'lucide-react'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { DataTable } from '@theopenlane/ui/data-table'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { AccessEventOrderField, type AccessEventWhereInput } from '@repo/codegen/src/schema'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import useFileExport from '@/components/shared/export/use-file-export'
import { ReadOnlyField } from '@/components/shared/read-only-field/read-only-field'
import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { useCanViewAccessEvents } from '@/lib/authz/use-can-view-access-events'
import { useGetAccessEvents } from '@/lib/graphql-hooks/access-event'
import { type AccessGrantNode } from '@/lib/graphql-hooks/access-grant'
import { formatDate } from '@/utils/date'
import { AccessEventsNote } from '../access-events/access-events-note'
import { ACCESS_EVENT_ORDER, ACCESS_EVENT_SORT_FIELDS, ACCESS_GRANT_EVENT_COLUMNS, accessEventExport } from '../access-events/table-config'
import { accessGrantDocumentsLabel, accessGrantStatusLabel } from './access-grant-status'

const AccessGrantEvents = ({ grantId }: { grantId: string }) => {
  const [pagination, setPagination, resetPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.TRUST_CENTER_ACCESS_GRANT_EVENTS)
  const where = useMemo<AccessEventWhereInput>(() => ({ accessGrantID: grantId }), [grantId])
  const [orderBy, setOrderBy] = useOrgTableSort(TableKeyEnum.TRUST_CENTER_ACCESS_GRANT_EVENTS, AccessEventOrderField, ACCESS_EVENT_ORDER)
  const { events, paginationMeta, isPending, isPlaceholderData, error } = useGetAccessEvents({ where, pagination, orderBy })
  useQueryErrorNotification({ error, description: 'Failed to load access events' })
  const { handleExport, isPending: isExporting } = useFileExport()

  const handleSortChange = (next: typeof orderBy) => {
    setOrderBy(next)
    resetPagination()
  }

  const handleDownload = () => {
    void handleExport(accessEventExport(where))
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-medium">Access events</h3>
        <Button variant="secondary" icon={<Download size={16} />} iconPosition="left" onClick={handleDownload} disabled={isExporting || events.length === 0}>
          Download
        </Button>
      </div>
      <AccessEventsNote />

      <div className="min-w-0 max-h-[45vh] overflow-y-auto">
        <TableEmptyStateProvider noun="access event">
          <DataTable
            columns={ACCESS_GRANT_EVENT_COLUMNS}
            data={isPlaceholderData ? [] : events}
            pagination={pagination}
            onPaginationChange={setPagination}
            paginationMeta={paginationMeta}
            loading={isPending || isPlaceholderData}
            sortFields={ACCESS_EVENT_SORT_FIELDS}
            onSortChange={handleSortChange}
            sorting={orderBy}
            tableKey={TableKeyEnum.TRUST_CENTER_ACCESS_GRANT_EVENTS}
            noDataMarkup={error ? <p className="text-sm text-muted-foreground">Access events could not be loaded. Refresh the page to try again.</p> : <TableEmptyState />}
          />
        </TableEmptyStateProvider>
      </div>
    </>
  )
}

type Props = {
  grant: AccessGrantNode
  onClose: () => void
}

export const AccessGrantDetailsDialog = ({ grant, onClose }: Props) => {
  const { canViewAccessEvents } = useCanViewAccessEvents()

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>Access for {grant.email}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4 rounded-md border p-4 md:grid-cols-4">
          <ReadOnlyField label="Email">{grant.email}</ReadOnlyField>
          {grant.name && <ReadOnlyField label="Name">{grant.name}</ReadOnlyField>}
          {grant.companyName && <ReadOnlyField label="Company">{grant.companyName}</ReadOnlyField>}
          {grant.agency && <ReadOnlyField label="Agency">{grant.agency}</ReadOnlyField>}
          {grant.subAgency && <ReadOnlyField label="Sub-agency">{grant.subAgency}</ReadOnlyField>}
          <ReadOnlyField label="Status">
            <Badge variant="document">{accessGrantStatusLabel(grant)}</Badge>
          </ReadOnlyField>
          <ReadOnlyField label="Documents">{accessGrantDocumentsLabel(grant)}</ReadOnlyField>
          <ReadOnlyField label="Approved On">{formatDate(grant.grantedAt)}</ReadOnlyField>
          <ReadOnlyField label="Expires">{formatDate(grant.expiresAt, 'No expiry')}</ReadOnlyField>
        </div>

        {canViewAccessEvents && <AccessGrantEvents grantId={grant.id} />}
      </DialogContent>
    </Dialog>
  )
}
