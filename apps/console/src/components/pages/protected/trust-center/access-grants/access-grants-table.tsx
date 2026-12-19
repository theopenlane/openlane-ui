'use client'

import React, { useMemo, useState } from 'react'
import { type ColumnDef } from '@theopenlane/ui/table-types'
import { DataTable } from '@theopenlane/ui/data-table'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { CheckCheck, FileText, ShieldOff } from 'lucide-react'
import { useOrgTablePagination } from '@/hooks/use-org-table-state'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { formatDate } from '@/utils/date'
import { AccessGrantAccessGrantScope, AccessGrantAccessGrantStatus } from '@repo/codegen/src/schema'
import { type AccessGrantNode, useApproveAccessGrant, useGetAccessGrants, useRevokeAccessGrant } from '@/lib/graphql-hooks/access-grant'
import { AccessGrantDocumentsDialog } from './access-grant-documents-dialog'

const documentsLabel = (grant: AccessGrantNode) => {
  const named = grant.trustCenterDocs.edges?.length ?? 0
  if (grant.scope === AccessGrantAccessGrantScope.SELECTED) return `${named} selected`
  return named > 0 ? `Full access + ${named}` : 'Full access'
}

const statusLabel = (grant: AccessGrantNode) => (grant.status === AccessGrantAccessGrantStatus.PENDING ? 'awaiting approval' : grant.status.toLowerCase())

const AccessGrantsTable = ({ canEdit }: { canEdit: boolean }) => {
  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.TRUST_CENTER_ACCESS_GRANTS)
  const [editingGrant, setEditingGrant] = useState<AccessGrantNode | null>(null)
  const [revokingGrant, setRevokingGrant] = useState<AccessGrantNode | null>(null)
  const { successNotification, errorNotification } = useNotification()
  const { grants, paginationMeta, isFetching } = useGetAccessGrants({ pagination })
  const { mutateAsync: approveGrant, isPending: isApproving } = useApproveAccessGrant()
  const { mutateAsync: revokeGrant } = useRevokeAccessGrant()

  const columns = useMemo<ColumnDef<AccessGrantNode>[]>(() => {
    const handleApprove = async (grant: AccessGrantNode) => {
      try {
        await approveGrant({ approveAccessGrantId: grant.id })
        successNotification({ title: 'Access Approved', description: `Access for ${grant.email} has been approved.` })
      } catch (error) {
        errorNotification({ title: 'Approve Failed', description: parseErrorMessage(error) })
      }
    }

    return [
      { accessorKey: 'email', header: 'Email', size: 220 },
      { accessorKey: 'name', header: 'Name', cell: ({ row }) => row.original.name || '-', size: 160 },
      { accessorKey: 'companyName', header: 'Company', cell: ({ row }) => row.original.companyName || '-', size: 160 },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant="document">{statusLabel(row.original)}</Badge>, size: 150 },
      { accessorKey: 'scope', header: 'Documents', cell: ({ row }) => documentsLabel(row.original), size: 140 },
      { accessorKey: 'grantedAt', header: 'Approved On', cell: ({ row }) => (row.original.grantedAt ? formatDate(row.original.grantedAt) : '-'), size: 120 },
      { accessorKey: 'expiresAt', header: 'Expires', cell: ({ row }) => (row.original.expiresAt ? formatDate(row.original.expiresAt) : '-'), size: 120 },
      {
        accessorKey: 'actions',
        header: '',
        size: 320,
        cell: ({ row }) => {
          const grant = row.original
          const canApprove = grant.status !== AccessGrantAccessGrantStatus.ACTIVE

          return (
            <div role="presentation" className="flex items-center justify-end gap-2" onClick={(event) => event.stopPropagation()}>
              <Button variant="secondary" onClick={() => setEditingGrant(grant)} icon={<FileText size={16} />} iconPosition="left">
                Documents
              </Button>
              {canApprove && (
                <Button disabled={isApproving} onClick={() => void handleApprove(grant)} icon={<CheckCheck size={16} />} iconPosition="left">
                  Approve
                </Button>
              )}
              {grant.status !== AccessGrantAccessGrantStatus.REVOKED && (
                <Button variant="secondary" onClick={() => setRevokingGrant(grant)} icon={<ShieldOff size={16} />} iconPosition="left">
                  Revoke
                </Button>
              )}
            </div>
          )
        },
      },
    ]
  }, [approveGrant, errorNotification, isApproving, successNotification])

  const visibleColumns = useMemo(() => (canEdit ? columns : columns.filter((column) => !('accessorKey' in column) || column.accessorKey !== 'actions')), [canEdit, columns])

  const handleRevoke = async () => {
    if (!revokingGrant) return

    try {
      await revokeGrant({ revokeAccessGrantId: revokingGrant.id })
      successNotification({ title: 'Access Revoked', description: `Access for ${revokingGrant.email} has been revoked.` })
    } catch (error) {
      errorNotification({ title: 'Revoke Failed', description: parseErrorMessage(error) })
    } finally {
      setRevokingGrant(null)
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
      <DataTable
        columns={visibleColumns}
        data={grants}
        pagination={pagination}
        onPaginationChange={setPagination}
        paginationMeta={paginationMeta}
        loading={isFetching}
        tableKey={TableKeyEnum.TRUST_CENTER_ACCESS_GRANTS}
      />
    </div>
  )
}

export default AccessGrantsTable
