'use client'

import { SELECT_COLUMN_ID } from '@theopenlane/ui/pinned-columns'
import { type ColumnDef } from '@theopenlane/ui/table-types'
import { type AllGroupsPaginatedFieldsFragment, type InviteInviteStatus, type InviteRole } from '@repo/codegen/src/schema.ts'
import { InviteActions } from '../actions/invite-actions'
import { formatDateSince } from '@/utils/date'
import { InvitationIconMapper } from '@/components/shared/enum-mapper/invitation-enum'
import { UserRoleIconMapper } from '@/components/shared/enum-mapper/user-role-enum'
import { GlobeIcon, LockIcon, StarsIcon, Copy } from 'lucide-react'
import React, { useMemo } from 'react'
import { Checkbox } from '@theopenlane/ui/checkbox'
import { TruncatedCell } from '@theopenlane/ui/data-table'
import { pageStyles } from '../page.styles'
import { useCopyToClipboard } from '@uidotdev/usehooks'
import { useNotification } from '@/hooks/useNotification'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { useOrgMemberPermissions } from '@/lib/authz/use-org-member-permissions'

export type InviteNode = {
  __typename?: 'Invite' | undefined
  id: string
  recipient: string
  status: InviteInviteStatus
  createdAt?: string
  role: InviteRole
  sendAttempts?: number
  joinRequest?: boolean | null
}

type TGroupTableForInvitesColumns = {
  selectedGroups: AllGroupsPaginatedFieldsFragment[]
  setSelectedGroups: React.Dispatch<React.SetStateAction<AllGroupsPaginatedFieldsFragment[]>>
  allGroups: AllGroupsPaginatedFieldsFragment[]
}

type TInvitesColumns = {
  closed: boolean
}

export const InvitesColumns = ({ closed }: TInvitesColumns) => {
  const [, copyToClipboard] = useCopyToClipboard()
  const { successNotification } = useNotification()
  const { canInvite } = useOrgMemberPermissions()

  const columns = useMemo((): ColumnDef<InviteNode>[] => {
    const { copyIcon, nameRow } = pageStyles()

    const handleCopy = (text: string) => {
      copyToClipboard(text)
      successNotification({
        title: 'Copied to clipboard',
        variant: 'success',
      })
    }

    const actionsColumn: ColumnDef<InviteNode> = {
      id: 'actions',
      header: '',
      cell: ({ row }) => <InviteActions inviteId={row.original.id} recipient={row.original.recipient} role={row.original.role} joinRequest={!!row.original.joinRequest} />,
      minSize: 90,
      size: 90,
    }

    const sendAttemptsColumn: ColumnDef<InviteNode> = {
      accessorKey: 'sendAttempts',
      header: () => <span className="whitespace-nowrap">Resend Attempts</span>,
      cell: ({ row }) => (row.original.joinRequest ? '-' : `${row.original.sendAttempts || 0}/5`),
      minSize: 180,
      size: 180,
    }

    return [
      {
        accessorKey: 'recipient',
        header: 'User',
        cell: ({ row }) => {
          return (
            <div className={nameRow()}>
              {row.original.recipient}
              <Copy width={16} height={16} className={copyIcon()} onClick={() => handleCopy(row.original.recipient)} />
            </div>
          )
        },
        minSize: 300,
        size: 300,
      },
      {
        accessorKey: 'joinRequest',
        header: 'Type',
        cell: ({ cell }) => (cell.getValue() ? 'Request to join' : 'Invitation'),
        minSize: 140,
        size: 140,
      },
      {
        accessorKey: 'role',
        header: 'Role',
        cell: ({ cell }) => {
          const role = cell.getValue() as InviteRole
          return (
            <div className="flex gap-2 items-center">
              {UserRoleIconMapper[role]}
              {getEnumLabel(role)}
            </div>
          )
        },
        minSize: 120,
        size: 120,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ cell }) => {
          const status = cell.getValue() as InviteInviteStatus
          return (
            <div className="flex gap-2 items-center">
              {InvitationIconMapper[status]}
              {getEnumLabel(status)}
            </div>
          )
        },
        minSize: 150,
        size: 150,
      },
      {
        accessorKey: 'createdAt',
        header: 'Created',
        cell: ({ cell }) => formatDateSince(cell.getValue() as string),
        minSize: 150,
        size: 150,
      },
      ...(closed ? [] : [sendAttemptsColumn]),
      ...(canInvite && !closed ? [actionsColumn] : []),
    ]
  }, [closed, canInvite, copyToClipboard, successNotification])

  return { columns }
}

export const groupTableForInvitesColumns = ({ allGroups, selectedGroups, setSelectedGroups }: TGroupTableForInvitesColumns) => {
  const columns: ColumnDef<AllGroupsPaginatedFieldsFragment>[] = [
    {
      id: SELECT_COLUMN_ID,
      header: () => {
        const isAllGroupsSelected = allGroups.length > 0 && allGroups.every((group) => selectedGroups.some((selectedGroup) => selectedGroup.id === group.id))
        const handleSelectAll = (checked: boolean) => {
          const pagedIds = new Set(allGroups.map((i) => i.id))

          setSelectedGroups((prev) => {
            if (checked) {
              const newItems = allGroups.filter((group) => !prev.some((p) => p.id === group.id))
              return [...prev, ...newItems]
            } else {
              return prev.filter((group) => !pagedIds.has(group.id))
            }
          })
        }

        return <Checkbox checked={isAllGroupsSelected} onCheckedChange={(checked) => handleSelectAll(!!checked)} />
      },

      cell: ({ row }) => {
        const item = row.original
        const isChecked = selectedGroups.some((selectedGroup) => selectedGroup.id === item.id)

        const handleToggle = (checked: boolean) => {
          setSelectedGroups((prev) => {
            if (checked) {
              if (prev.some((p) => p.id === item.id)) return prev
              return [...prev, item]
            } else {
              return prev.filter((sel) => sel.id !== item.id)
            }
          })
        }

        return <Checkbox checked={isChecked} onCheckedChange={(checked) => handleToggle(!!checked)} />
      },
      size: 50,
      maxSize: 50,
    },
    {
      header: 'Name',
      accessorKey: 'name',
      cell: ({ row }) => {
        const isAutoGenerated = row.original.isManaged
        return (
          <div className="flex gap-2">
            {isAutoGenerated ? (
              <div className="flex gap-1">
                <StarsIcon className="mt-0.5" width={16} height={16} />
                <div className="flex flex-col gap-1">
                  <span className="text-sm whitespace-nowrap">{row.getValue('name')}</span>
                  <p className="text-xs text-text-light">Prebuilt</p>
                </div>
              </div>
            ) : (
              <span>{row.getValue('name')}</span>
            )}
          </div>
        )
      },
    },
    {
      header: 'Description',
      accessorKey: 'description',
      cell: ({ row }) => <TruncatedCell>{(row.getValue('description') as string) || '-'}</TruncatedCell>,
    },
    {
      header: 'Visibility',
      accessorKey: 'visibility',
      cell: ({ row }) => {
        const value = row.original.setting?.visibility
        return (
          <span className="flex items-center gap-2 capitalize">
            {value === 'PUBLIC' ? <GlobeIcon height={18} /> : <LockIcon height={18} />}
            {value?.toLowerCase()}
          </span>
        )
      },
    },
  ]

  return columns
}
