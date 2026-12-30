'use client'

import React, { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { DataTable } from '@theopenlane/ui/data-table'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { ExportExportFormat, ExportExportType, type AccessEventWhereInput } from '@repo/codegen/src/schema'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import useFileExport from '@/components/shared/export/use-file-export'
import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { useGetAccessEvents } from '@/lib/graphql-hooks/access-event'
import { type AccessGrantNode } from '@/lib/graphql-hooks/access-grant'
import { formatDate } from '@/utils/date'
import { AccessEventsNote } from '../access-events/access-events-note'
import { ACCESS_EVENT_EXPORT_FIELDS, ACCESS_EVENT_ORDER, ACCESS_GRANT_EVENT_COLUMNS } from '../access-events/table-config'
import { accessGrantDocumentsLabel, accessGrantStatusLabel } from './access-grant-status'

type Props = {
  grant: AccessGrantNode
  onClose: () => void
}

const Detail = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-1">
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className="text-sm wrap-break-word">{children}</dd>
  </div>
)

export const AccessGrantDetailsDialog = ({ grant, onClose }: Props) => {
  const [pagination, setPagination] = useState<TPagination>(DEFAULT_PAGINATION)
  const where = useMemo<AccessEventWhereInput>(() => ({ accessGrantID: grant.id }), [grant.id])
  const { events, paginationMeta, isPending, isPlaceholderData, error } = useGetAccessEvents({ where, pagination, orderBy: ACCESS_EVENT_ORDER })
  useQueryErrorNotification({ error, description: 'Failed to load access events' })
  const { handleExport, isPending: isExporting } = useFileExport()

  const handleDownload = () => {
    void handleExport({
      exportType: ExportExportType.ACCESS_EVENT,
      filters: JSON.stringify(where),
      fields: ACCESS_EVENT_EXPORT_FIELDS,
      format: ExportExportFormat.CSV,
    })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>Access for {grant.email}</DialogTitle>
        </DialogHeader>

        <dl className="grid grid-cols-2 gap-4 rounded-md border p-4 md:grid-cols-4">
          <Detail label="Email">{grant.email}</Detail>
          {grant.name && <Detail label="Name">{grant.name}</Detail>}
          {grant.companyName && <Detail label="Company">{grant.companyName}</Detail>}
          {grant.agency && <Detail label="Agency">{grant.agency}</Detail>}
          {grant.subAgency && <Detail label="Sub-agency">{grant.subAgency}</Detail>}
          <Detail label="Status">
            <Badge variant="document">{accessGrantStatusLabel(grant)}</Badge>
          </Detail>
          <Detail label="Documents">{accessGrantDocumentsLabel(grant)}</Detail>
          <Detail label="Approved on">{formatDate(grant.grantedAt)}</Detail>
          <Detail label="Expires">{formatDate(grant.expiresAt, 'No expiry')}</Detail>
        </dl>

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
              tableKey={TableKeyEnum.TRUST_CENTER_ACCESS_GRANT_EVENTS}
              noDataMarkup={<TableEmptyState />}
            />
          </TableEmptyStateProvider>
        </div>
      </DialogContent>
    </Dialog>
  )
}
