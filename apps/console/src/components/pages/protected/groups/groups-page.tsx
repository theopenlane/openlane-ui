'use client'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import React, { useEffect, useMemo, useState } from 'react'
import { PageHeading } from '@theopenlane/ui/page-heading'
import GroupsTable from '@/components/pages/protected/groups/components/groups-table'
import { PlusCircle, SearchIcon, Upload } from 'lucide-react'
import { type GetAllGroupsQueryVariables, type GroupWhereInput } from '@repo/codegen/src/schema'
import CreateGroupDialog from './components/dialogs/create-group-dialog'
import GroupDetailsSheet from './components/group-details-sheet'
import { Input } from '@theopenlane/ui/input'
import { TableFilter } from '@/components/shared/table-filter/table-filter'
import { useSession } from 'next-auth/react'
import { useDebounce } from '@uidotdev/usehooks'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import GroupInfiniteCards from '@/components/pages/protected/groups/components/group-infinite-cards.tsx'
import { Button } from '@theopenlane/ui/button'
import { type VisibilityState } from '@theopenlane/ui/table-types'
import { getGroupTableColumns } from './table/columns'
import ColumnVisibilityMenu, { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import TableCardView from '@/components/shared/table-card-view/table-card-view'
import { hasPermission } from '@/lib/authz/utils'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { whereGenerator, whereContainsKey } from '@/components/shared/table-filter/where-generator'
import { type TQuickFilter } from '@/components/shared/table-filter/table-filter-helper'
import { type TFilterState } from '@/components/shared/table-filter/filter-storage'
import { mapGroupsFilterKey, useGroupsFilters } from './table/table-config'
import { useOrgTablePagination, useOrgTableViewMode } from '@/hooks/use-org-table-state'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { IMPORT_ROUTES } from '@/components/shared/record-import/lib/import-routes'
import { useOpenImport } from '@/components/shared/record-import/lib/use-open-import'
import Menu from '@/components/shared/menu/menu'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { tableActionAnchor } from '@/components/shared/element-anchor/element-anchor'
import ExportGroupsDialog from './components/dialogs/export-groups-dialog'
import ExportMenuItem from '@/components/shared/export/export-menu-item'
import { useGroupsExport } from './use-groups-export'
import MenuItem from '@/components/shared/menu/menu-item'

const GroupsPage = () => {
  const [activeTab, setActiveTab] = useOrgTableViewMode(TableKeyEnum.GROUP)
  const [whereFilters, setWhereFilters] = useState<GroupWhereInput | null>(null)
  const [orderBy, setOrderBy] = useState<GetAllGroupsQueryVariables['orderBy']>()
  const [searchQuery, setSearchQuery] = useState('')
  const openImport = useOpenImport()
  const [isExportOpen, setIsExportOpen] = useState(false)
  const { data: session } = useSession()
  const debouncedSearchQuery = useDebounce(searchQuery, 300)
  const defaultVisibility: VisibilityState = {
    id: false,
    updatedAt: false,
    updatedBy: false,
    createdAt: false,
    createdBy: false,
    name: false,
  }

  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.GROUP, defaultVisibility))
  const { setCrumbs } = React.use(BreadcrumbContext)
  const { data: permissions } = useOrganizationRoles()
  const filterFields = useGroupsFilters()
  const quickFilters: TQuickFilter[] = useMemo(() => {
    return [
      {
        label: 'All Groups',
        key: 'allGroups',
        type: 'custom',
        getCondition: () =>
          ({
            or: [{ hasMembersWith: [{ userID: session?.user?.userId ?? '' }] }, { isManaged: true }],
          }) as TFilterState,
        isActive: false,
      },
      {
        label: 'My Groups',
        key: 'myGroups',
        type: 'custom',
        getCondition: () =>
          ({
            and: [{ hasMembersWith: [{ userID: session?.user?.userId ?? '' }] }],
          }) as TFilterState,
        isActive: false,
      },
      {
        label: 'System Managed Groups',
        key: 'systemManaged',
        type: 'custom',
        getCondition: () =>
          ({
            and: [{ isManaged: true }],
          }) as TFilterState,
        isActive: false,
      },
    ]
  }, [session?.user?.userId])

  const whereFilter = useMemo(() => {
    if (whereFilters === null) return null

    const searchClause: GroupWhereInput[] = debouncedSearchQuery ? [{ or: [{ nameContainsFold: debouncedSearchQuery }, { displayNameContainsFold: debouncedSearchQuery }] }] : []

    const baseWhere = whereGenerator<GroupWhereInput>(whereFilters, mapGroupsFilterKey)
    const includeSystemManaged = baseWhere?.and?.map((x) => x.isManaged).find((v) => v !== undefined)
    const andClauses = baseWhere?.and ?? []
    const extractedUserId = andClauses
      .flatMap((x) => x.hasMembersWith ?? [])
      .map((m) => m.userID)
      .find((id) => id !== undefined)
    const hasIsManagedFilter = whereContainsKey(baseWhere, 'isManaged')
    if (includeSystemManaged) {
      if (extractedUserId) {
        return {
          and: [
            {
              hasMembersWith: [
                {
                  userID: extractedUserId ?? session?.user?.userId ?? '',
                },
              ],
            },
            ...searchClause,
          ],
        } as GroupWhereInput
      } else {
        return {
          ...(searchClause.length > 0 ? { and: searchClause } : {}),
        } as GroupWhereInput
      }
    }

    const conditions: GroupWhereInput = {
      ...baseWhere,
      ...(hasIsManagedFilter ? {} : { isManaged: false }),
      ...(searchClause.length > 0 ? { and: [...(baseWhere.and || []), ...searchClause] } : {}),
    }

    return conditions
  }, [whereFilters, debouncedSearchQuery, session?.user?.userId])

  const orderByFilter = useMemo(() => {
    return orderBy || undefined
  }, [orderBy])

  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.GROUP, {
    restorePage: { where: whereFilter, orderBy: orderByFilter, ready: whereFilter !== null },
  })

  const { mappedColumns } = getGroupTableColumns({})

  const { exportGroups, isExporting } = useGroupsExport({ where: whereFilter, orderBy: orderByFilter, columnVisibility })

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'User Management', href: '/user-management' },
      { label: 'Groups', href: '/user-management/groups' },
    ])
  }, [setCrumbs])

  return (
    <>
      <PageHeading eyebrow="user management" heading={'Groups'} />
      <TableEmptyStateProvider noun="group" searchTerm={searchQuery} onSearchChange={setSearchQuery}>
        <div className="flex items-center gap-2 my-2">
          <Input
            value={searchQuery}
            name="groupSearch"
            placeholder="Search..."
            onChange={(e) => setSearchQuery(e.currentTarget.value)}
            icon={<SearchIcon width={17} />}
            iconPosition="left"
            variant="searchTable"
          />
          <TableCardView activeTab={activeTab} onTabChange={setActiveTab}></TableCardView>
          <div className="grow flex flex-row items-center gap-2 justify-end">
            <Menu
              closeOnSelect={true}
              triggerAnchor={tableActionAnchor(ObjectTypes.GROUP, 'actions-menu')}
              content={(close) => (
                <>
                  <MenuItem
                    {...tableActionAnchor(ObjectTypes.GROUP, 'bulk-upload')}
                    icon={<Upload size={16} strokeWidth={2} />}
                    onSelect={() => {
                      close()
                      openImport(IMPORT_ROUTES[ObjectTypes.GROUP])
                    }}
                  >
                    Bulk Upload
                  </MenuItem>
                  <ExportMenuItem onExport={() => setIsExportOpen(true)} onSelected={close} disabled={!whereFilter} isExporting={isExporting} anchor={tableActionAnchor(ObjectTypes.GROUP, 'export')} />
                </>
              )}
            />
            {isExportOpen && <ExportGroupsDialog open onOpenChange={setIsExportOpen} onExport={exportGroups} />}
            {mappedColumns && columnVisibility && setColumnVisibility && (
              <ColumnVisibilityMenu mappedColumns={mappedColumns} columnVisibility={columnVisibility} setColumnVisibility={setColumnVisibility} storageKey={TableKeyEnum.GROUP} />
            )}
            {filterFields && filterFields.length > 0 && <TableFilter filterFields={filterFields} onFilterChange={setWhereFilters} pageKey={TableKeyEnum.GROUP} quickFilters={quickFilters} />}
            {hasPermission(permissions?.roles, AccessEnum.CanCreateGroup, session) && (
              <CreateGroupDialog
                trigger={
                  <Button className="h-8 !px-2" icon={<PlusCircle />} iconPosition="left" {...tableActionAnchor(ObjectTypes.GROUP, 'create')}>
                    Create
                  </Button>
                }
              />
            )}
          </div>
        </div>

        {activeTab === 'table' ? (
          <GroupsTable
            key="table"
            onSortChange={setOrderBy}
            whereFilter={whereFilter}
            orderByFilter={orderByFilter}
            pagination={pagination}
            onPaginationChange={setPagination}
            columnVisibility={columnVisibility}
            setColumnVisibility={setColumnVisibility}
          />
        ) : (
          <GroupInfiniteCards whereFilter={whereFilter} orderByFilter={orderByFilter} />
        )}
      </TableEmptyStateProvider>

      <GroupDetailsSheet />
    </>
  )
}

export default GroupsPage
