'use client'

import { type ColumnDef } from '@theopenlane/ui/table-types'
import { formatDate } from '@/utils/date'
import { Button } from '@theopenlane/ui/button'
import { Building2, Calendar, CheckCheck, Mail, XIcon, Zap } from 'lucide-react'
import { createSelectColumn } from '@/components/shared/crud-base/columns/select-column'
import { defineFilterFields } from '@/types'
import React from 'react'
import { AuthorDisplay } from '@/components/shared/user-display/author-cell'
import { type ResolvedAuthor } from '@/lib/authors'
import { type TrustCenterNdaRequestWhereInput } from '@repo/codegen/src/schema'

export type NdaRequestRow = {
  id: string
  firstName: string
  lastName: string
  companyName: string
  email: string
  createdAt: string
  approvedAt?: string
  approvedBy?: ResolvedAuthor
  autoApproved: boolean
  needsApproval: boolean
  signedAt?: string
}

type NdaRequestColumnOptions = {
  showActions?: boolean
  showApprovedOn?: boolean
  showSignedOn?: boolean
  showSelect?: boolean
  selectedRows?: { id: string }[]
  setSelectedRows?: React.Dispatch<React.SetStateAction<{ id: string }[]>>
  onApprove?: (id: string) => void
  onDeny?: (id: string) => void
  actionLoadingId?: string | null
  actionLoadingType?: 'approve' | 'deny' | null
}

export const getNdaRequestColumns = ({
  showActions,
  showApprovedOn,
  showSignedOn,
  showSelect,
  selectedRows = [],
  setSelectedRows,
  onApprove,
  onDeny,
  actionLoadingId,
  actionLoadingType,
}: NdaRequestColumnOptions = {}): ColumnDef<NdaRequestRow>[] => {
  const columns: ColumnDef<NdaRequestRow>[] = []

  if (showSelect && setSelectedRows) {
    columns.push(createSelectColumn<NdaRequestRow>(selectedRows, setSelectedRows))
  }

  columns.push(
    { accessorKey: 'firstName', header: 'First Name', size: 120 },
    { accessorKey: 'lastName', header: 'Last Name', size: 120 },
    { accessorKey: 'companyName', header: 'Company', size: 120 },
    { accessorKey: 'email', header: 'Email', size: 120 },
    {
      accessorKey: 'createdAt',
      header: 'Requested On',
      cell: ({ row }) => (row.original.createdAt ? formatDate(row.original.createdAt) : '-'),
      size: 120,
    },
  )

  if (showApprovedOn || showSignedOn) {
    columns.push({
      accessorKey: 'approvedBy',
      header: 'Approved By',
      cell: ({ row }) => {
        const { approvedBy, autoApproved } = row.original
        if (approvedBy) return <AuthorDisplay author={approvedBy} className="truncate" />
        if (autoApproved) {
          return (
            <span className="inline-flex items-center gap-1.5">
              <Zap size={14} className="shrink-0 text-muted-foreground" />
              Auto-approved
            </span>
          )
        }
        return <span className="text-muted-foreground">-</span>
      },
      size: 160,
    })
  }

  if (showApprovedOn) {
    columns.push({
      accessorKey: 'approvedAt',
      header: 'Approved On',
      cell: ({ row }) => (row.original.approvedAt ? formatDate(row.original.approvedAt) : '-'),
      size: 120,
    })
  }

  if (showSignedOn) {
    columns.push({
      accessorKey: 'signedAt',
      header: 'Signed On',
      cell: ({ row }) => (row.original.signedAt ? formatDate(row.original.signedAt) : '-'),
      size: 120,
    })
  }

  if (showActions) {
    columns.push({
      accessorKey: 'actions',
      header: '',
      cell: ({ row }) => {
        if (!row.original.needsApproval) return null

        const requestId = row.original.id
        const isApproving = actionLoadingId === requestId && actionLoadingType === 'approve'
        const isDenying = actionLoadingId === requestId && actionLoadingType === 'deny'

        return (
          <div role="presentation" className="flex items-center gap-4 justify-end" onClick={(event) => event.stopPropagation()} onMouseDown={(event) => event.stopPropagation()}>
            <Button loading={isApproving} disabled={isApproving || isDenying} onClick={() => onApprove?.(requestId)} icon={<CheckCheck size={16} />} iconPosition="left">
              Approve
            </Button>
            <Button variant="secondary" loading={isDenying} disabled={isApproving || isDenying} onClick={() => onDeny?.(requestId)} icon={<XIcon size={16} />} iconPosition="left">
              Deny
            </Button>
          </div>
        )
      },
      size: 170,
    })
  }

  return columns
}

export const ndaRequestsFilterFields = defineFilterFields<TrustCenterNdaRequestWhereInput>()([
  {
    key: 'companyNameContainsFold',
    label: 'Company Name',
    type: 'text',
    icon: Building2,
  },
  {
    key: 'createdAt',
    label: 'Created At',
    type: 'dateRange',
    icon: Calendar,
  },
  {
    key: 'emailContainsFold',
    label: 'Email',
    type: 'text',
    icon: Mail,
  },
  {
    key: 'autoApproved',
    label: 'Auto-approved',
    type: 'boolean',
    icon: Zap,
  },
])
