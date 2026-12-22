'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { OrderDirection, type OrgMembership, OrgMembershipOrderField, type OrgMembershipRole, type OrgMembershipWhereInput, type User, UserAuthProvider } from '@repo/codegen/src/schema'
import { pageStyles } from './page.styles'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Copy, Info, KeyRoundIcon } from 'lucide-react'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { DataTable } from '@theopenlane/ui/data-table'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { type ColumnDef } from '@theopenlane/ui/table-types'
import Image from 'next/image'
import { useCopyToClipboard, useDebounce } from '@uidotdev/usehooks'
import { useSession } from 'next-auth/react'
import { Badge } from '@theopenlane/ui/badge'
import { useSelectColumn } from '@/components/shared/crud-base/columns/select-column'
import { MemberDisplay } from '@/components/shared/user-display/author-cell'
import { MemberActions } from './actions/member-actions'
import { MembersBulkActions } from './actions/members-bulk-actions'
import { AdditionalRolesCell } from '@/components/shared/organization-roles/additional-roles-cell'
import { useNotification } from '@/hooks/useNotification'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { useOrganization } from '@/hooks/useOrganization'
import { useGetOrganizationSetting } from '@/lib/graphql-hooks/organization'
import { Avatar } from '@/components/shared/avatar/avatar'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { formatDateSince } from '@/utils/date'
import { getAuthProviderLabel } from '@/components/shared/enum-mapper/auth-provider-enum'
import { UserRoleIconMapper } from '@/components/shared/enum-mapper/user-role-enum'
import { useGetOrgMemberships, useHistoricalMemberNames } from '@/lib/graphql-hooks/member'
import { useOrgMemberPermissions } from '@/lib/authz/use-org-member-permissions'
import MembersTableToolbar from '@/components/pages/protected/user-management/members/members-table-toolbar.tsx'
import { MEMBERS_SORT_FIELDS } from './table/table-config'
import { whereGenerator } from '@/components/shared/table-filter/where-generator'
import { mapMembersFilterKey } from './table/table-config'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { toHumanLabel } from '@/utils/strings'
import { getSsoExemptReason, getTfaEnforcedReason } from './member-status'
import { useMembersExport } from './use-members-export'
import { MEMBER_SECURITY_COLUMN_SIZE, MemberSecurityCell } from './table/member-security-cell'

export type ExtendedOrgMembershipWhereInput = OrgMembershipWhereInput & {
  providersIn?: UserAuthProvider[]
}

export const MembersTable = () => {
  const { nameRow, copyIcon } = pageStyles()
  const { data: sessionData } = useSession()
  const { currentOrgId } = useOrganization()
  const { data: orgSettingData } = useGetOrganizationSetting(currentOrgId || '')
  const orgSetting = orgSettingData?.organization?.setting
  const ssoEnforced = !!(orgSetting?.identityProvider && orgSetting.identityProvider !== 'NONE' && orgSetting.identityProviderLoginEnforced)
  const exemptDomains = useMemo(() => orgSetting?.ssoExemptDomains ?? [], [orgSetting?.ssoExemptDomains])
  const [filters, setFilters] = useState<ExtendedOrgMembershipWhereInput | null>(null)
  const [selectedIds, setSelectedIds] = useState<{ id: string }[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [, copyToClipboard] = useCopyToClipboard()
  const { successNotification } = useNotification()
  const [pagination, setPagination, resetPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.MEMBER)
  const debouncedSearch = useDebounce(searchTerm, 300)
  const [orderBy, setOrderBy] = useOrgTableSort(TableKeyEnum.MEMBER, OrgMembershipOrderField, [
    {
      field: OrgMembershipOrderField.created_at,
      direction: OrderDirection.DESC,
    },
  ])

  const includeDeleted = filters?.and?.some((condition) => condition.includeDeleted === true) ?? false
  const searchingHistory = includeDeleted && !!debouncedSearch.trim()
  const historyNames = useHistoricalMemberNames(searchingHistory)

  const whereFilters: OrgMembershipWhereInput = useMemo(() => {
    const conditions = filters?.and ?? []
    const term = debouncedSearch.trim()
    const searchName = term.toLowerCase()

    const matchingIDs = searchingHistory ? historyNames.data?.filter(({ user }) => user.displayName.toLowerCase().includes(searchName)).map(({ id }) => id) : undefined
    const search = matchingIDs?.length ? { idIn: matchingIDs } : { hasUserWith: [{ displayNameContainsFold: term }] }

    const filtersWithSearch = {
      ...filters,
      includeDeleted,
      and: [...conditions.filter((condition) => condition.includeDeleted === undefined), ...(term ? [search] : [])],
    }

    const result = whereGenerator<OrgMembershipWhereInput>(filtersWithSearch, mapMembersFilterKey)

    if (Array.isArray(result.and)) {
      const userClauses = result.and.filter((e) => Array.isArray(e.hasUserWith)) as Array<{ hasUserWith: Array<Record<string, unknown>> }>

      if (userClauses.length > 1) {
        const mergedInner = Object.assign({}, ...userClauses.map((e) => e.hasUserWith[0] ?? {}))

        result.and = [...result.and.filter((e) => !Array.isArray(e.hasUserWith)), { hasUserWith: [mergedInner] }]
      }
    }

    return result
  }, [filters, debouncedSearch, includeDeleted, searchingHistory, historyNames.data])

  const { members, error, isLoading, paginationMeta } = useGetOrgMemberships({
    where: whereFilters,
    orderBy: orderBy,
    pagination,
    enabled: !!filters && (!searchingHistory || !historyNames.isPending),
  })

  const { exportMembers, isExporting } = useMembersExport({ where: whereFilters, orderBy, ssoEnforced, exemptDomains })

  const { canManageMembers } = useOrgMemberPermissions()
  const currentUserId = sessionData?.user?.userId

  const canSelectMember = useCallback((member: OrgMembership) => !member.isDeleted && !!currentUserId && member.user?.id !== currentUserId, [currentUserId])
  const selectColumn = useSelectColumn<OrgMembership>(selectedIds, setSelectedIds, canSelectMember)

  const selectedMembers = useMemo(() => members.filter((member) => canSelectMember(member) && selectedIds.some((selected) => selected.id === member.id)), [members, selectedIds, canSelectMember])

  useEffect(() => {
    setSelectedIds([])
  }, [pagination.page, pagination.pageSize, debouncedSearch, filters, orderBy])

  const sortedMembers = useMemo(() => {
    if (!currentUserId) return members
    return [...members].sort((a, b) => {
      if (a.user?.id === currentUserId) return -1
      if (b.user?.id === currentUserId) return 1
      return 0
    })
  }, [members, currentUserId])

  const handleCopy = (text: string) => {
    copyToClipboard(text)
    successNotification({
      title: 'Copied to clipboard',
      variant: 'success',
    })
  }

  useQueryErrorNotification({ error: (searchingHistory ? historyNames.error : null) ?? error, description: 'Failed to load members' })

  const providerIcon = (provider: UserAuthProvider) => {
    switch (provider) {
      case UserAuthProvider.GOOGLE:
        return <Image src="/icons/brand/google.svg" width={18} height={18} alt="" />
      case UserAuthProvider.GITHUB:
        return <Image src="/icons/brand/github.svg" width={18} height={18} alt="" />
      default:
        return <KeyRoundIcon width={18} />
    }
  }

  const ssoColumn: ColumnDef<OrgMembership> = {
    id: 'sso',
    header: 'SSO',
    cell: ({ row }) => {
      const exemptReason = getSsoExemptReason(row.original, exemptDomains)
      return <MemberSecurityCell enforced={!exemptReason} label={exemptReason ? 'Exempt' : 'Enforced'} description={exemptReason ?? 'Single sign-on is enforced for this member.'} />
    },
    size: MEMBER_SECURITY_COLUMN_SIZE,
    minSize: MEMBER_SECURITY_COLUMN_SIZE,
  }

  const tfaColumn: ColumnDef<OrgMembership> = {
    id: 'tfa',
    header: '2FA',
    cell: ({ row }) => {
      const enforced = !!row.original.tfaEnforced
      return (
        <MemberSecurityCell
          enforced={enforced}
          label={enforced ? 'Enforced' : 'Not enforced'}
          description={enforced ? getTfaEnforcedReason(row.original) : 'Two-factor authentication is not enforced for this member.'}
        />
      )
    },
    size: MEMBER_SECURITY_COLUMN_SIZE,
    minSize: MEMBER_SECURITY_COLUMN_SIZE,
  }

  const actionsColumn: ColumnDef<OrgMembership> = {
    id: 'actions',
    header: '',
    cell: ({ row }) => {
      const member = row.original

      return (
        <MemberActions
          disabledReason={member.isDeleted ? 'User is no longer a member of this organization' : undefined}
          memberName={member.user?.displayName}
          memberId={member.id}
          memberUserId={member.user?.id}
          memberRole={member.role}
          additionalRoles={member.additionalRoles}
          memberSSOExempt={member.ssoExempt ?? false}
          memberTFAEnforced={member.tfaEnforced ?? false}
        />
      )
    },
    size: 80,
  }

  const columns: ColumnDef<OrgMembership>[] = [
    ...(canManageMembers ? [selectColumn] : []),
    {
      accessorKey: 'user.displayName',
      header: 'Name',
      cell: ({ row }) => {
        const fullName = `${row.original.user.displayName}` || `${row.original.user.email}`
        const isCurrentUser = row.original.user?.id === currentUserId
        return (
          <div className={nameRow()}>
            <MemberDisplay isDeleted={row.original.isDeleted} displayName={fullName} avatarVariant="small" avatarClassName="h-5 w-5">
              <Avatar variant="small" entity={row.original.user as User} />
              {fullName}
            </MemberDisplay>
            {isCurrentUser && <Badge variant="outline">me</Badge>}
            <Copy width={16} height={16} className={copyIcon()} onClick={() => handleCopy(fullName)} />
          </div>
        )
      },
      size: 200,
    },
    {
      accessorKey: 'user.email',
      header: 'Email',
      cell: ({ row }) => {
        const email = row.original.user.email

        if (!email) {
          return 'N/A'
        }

        return (
          <div className={nameRow()}>
            {email}
            <Copy width={16} height={16} className={copyIcon()} onClick={() => handleCopy(email)} />
          </div>
        )
      },
      size: 250,
      minSize: 250,
    },
    {
      id: 'additionalRoles',
      header: () => (
        <span className="flex items-center gap-1.5">
          Additional Roles
          <SystemTooltip icon={<Info size={14} />} content={<p>Functional roles layered on top of the base role to grant specific access (e.g. Policy Manager, Risk Manager).</p>} />
        </span>
      ),
      cell: ({ row }) => <AdditionalRolesCell roles={row.original.additionalRoles} />,
      size: 180,
      minSize: 160,
    },
    {
      accessorKey: 'createdAt',
      header: 'Joined',
      cell: ({ cell }) => formatDateSince(cell.getValue() as string),
      size: 120,
      minSize: 120,
    },
    {
      accessorKey: 'user.authProvider',
      header: 'Provider',
      cell: ({ cell }) => {
        const provider = cell.getValue() as UserAuthProvider
        return (
          <div className={nameRow()}>
            {providerIcon(provider)}
            {getAuthProviderLabel(provider)}
          </div>
        )
      },
      size: 140,
      minSize: 140,
    },
    {
      accessorKey: 'role',
      header: 'Role',
      cell: ({ cell }) => {
        const role = cell.getValue() as OrgMembershipRole
        return (
          <div className="flex gap-2 items-center">
            {UserRoleIconMapper[role]}
            {toHumanLabel(role)}
          </div>
        )
      },
      size: 150,
      maxSize: 180,
    },
    ...(ssoEnforced ? [ssoColumn] : []),
    tfaColumn,
    ...(canManageMembers ? [actionsColumn] : []),
  ]

  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
    resetPagination()
  }

  const handleFilterChange = useCallback(
    (nextFilters: ExtendedOrgMembershipWhereInput) => {
      setFilters(nextFilters)
      resetPagination()
    },
    [resetPagination],
  )

  return (
    <div>
      <TableEmptyStateProvider noun="member" searchTerm={searchTerm} onSearchChange={handleSearchChange}>
        <div className="flex items-center gap-2">
          <div className="grow">
            <MembersTableToolbar
              searching={isLoading}
              setFilters={handleFilterChange}
              searchTerm={searchTerm}
              setSearchTerm={handleSearchChange}
              hideFilter={canManageMembers && selectedMembers.length > 0}
              onExport={exportMembers}
              isExporting={isExporting}
              exportDisabled={!filters || (searchingHistory && !historyNames.isSuccess)}
            />
          </div>
          {canManageMembers && selectedMembers.length > 0 && <MembersBulkActions selectedMembers={selectedMembers} onClear={() => setSelectedIds([])} />}
        </div>

        <DataTable
          loading={isLoading}
          columns={columns}
          sortFields={MEMBERS_SORT_FIELDS}
          sorting={orderBy}
          onSortChange={setOrderBy}
          data={sortedMembers}
          getRowClass={(member) => (member.isDeleted ? 'grayscale text-muted-foreground opacity-75' : undefined)}
          pagination={pagination}
          onPaginationChange={(pagination: TPagination) => setPagination(pagination)}
          paginationMeta={paginationMeta}
          tableKey={TableKeyEnum.MEMBER}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </div>
  )
}
