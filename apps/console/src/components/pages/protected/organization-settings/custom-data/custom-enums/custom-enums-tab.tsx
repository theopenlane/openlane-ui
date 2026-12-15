'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import React, { type FC, useState, useMemo, useCallback, useEffect } from 'react'
import { useDebounce } from '@uidotdev/usehooks'
import { Check, SquarePlus, LoaderCircle, Search as SearchIcon } from 'lucide-react'

import { Input } from '@theopenlane/ui/input'
import { Button } from '@theopenlane/ui/button'
import { type Option } from '@theopenlane/ui/multiple-selector'
import { DataTable } from '@theopenlane/ui/data-table'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { Tabs, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'

import { SearchableSingleSelect } from '@/components/shared/searchableSingleSelect/searchable-single-select'
import { useSmartRouter } from '@/hooks/useSmartRouter'
import { CUSTOM_ENUMS_SORT_FIELDS, useGetCustomEnumColumns } from './custom-enums-table-config'
import { CreateEnumSheet } from './create-enum-sheet'
import { DEFAULT_ENUM_GROUP, DEFAULT_ENUM_OWNERSHIP, ENUM_GROUP_MAP, ENUM_GROUP_OPTIONS, ENUM_OWNERSHIP_MAP, ENUM_OWNERSHIPS, getEnumFilter, type TEnumOwnership } from './custom-enums-config'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useCustomTypeEnumsPaginated, useDeleteCustomTypeEnum, useShadowedSystemEnumIds } from '@/lib/graphql-hooks/custom-type-enum'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import ColumnVisibilityMenu, { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu'
import { type VisibilityState } from '@theopenlane/ui/table-types'
import { CustomTypeEnumOrderField, OrderDirection } from '@repo/codegen/src/schema'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { hasPermission } from '@/lib/authz/utils'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { useSession } from 'next-auth/react'
import { tableActionAnchor } from '@/components/shared/element-anchor/element-anchor'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { isOneOf } from '@/utils/type-guards'

const isEnumOwnership = isOneOf(ENUM_OWNERSHIPS)

const DEFAULT_ENUM_COLUMN_VISIBILITY: VisibilityState = {
  objectType: false,
  field: false,
  createdBy: false,
  createdAt: false,
  updatedBy: false,
  updatedAt: false,
}

const renderEnumGroupOption = ({ value, label }: Option, isSelected?: boolean) => {
  const { icon: Icon } = ENUM_GROUP_MAP[value]
  return (
    <span className="flex w-full min-w-0 items-center gap-2">
      <Icon size={16} className="shrink-0 text-muted-foreground" />
      <span className="truncate">{label}</span>
      {isSelected && <Check size={16} className="ml-auto shrink-0" />}
    </span>
  )
}

const CustomEnumsTab: FC = () => {
  const { push } = useSmartRouter()
  const { successNotification, errorNotification } = useNotification()
  const { data: permission } = useOrganizationRoles()
  const { data: session } = useSession()
  const canCreateEnum = hasPermission(permission?.roles, AccessEnum.CanCreateCustomTypeEnum, session)
  const canEditEnum = hasPermission(permission?.roles, AccessEnum.CanEditCustomTypeEnum, session)
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.CUSTOM_ENUMS, DEFAULT_ENUM_COLUMN_VISIBILITY))
  const [orderBy, setOrderBy] = useOrgTableSort(TableKeyEnum.CUSTOM_ENUMS, CustomTypeEnumOrderField, [
    {
      field: CustomTypeEnumOrderField.name,
      direction: OrderDirection.ASC,
    },
  ])

  const [filter, setFilter] = useState<string>(DEFAULT_ENUM_GROUP)
  const [ownership, setOwnership] = useState<TEnumOwnership>(DEFAULT_ENUM_OWNERSHIP)
  const [searchValue, setSearchValue] = useState('')
  const debouncedSearch = useDebounce(searchValue, 300)

  const [enumToDelete, setEnumToDelete] = useState<{ id: string; name: string } | null>(null)

  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.CUSTOM_ENUMS)

  const { shadowedIds, isResolved: isShadowingResolved } = useShadowedSystemEnumIds()

  const whereFilter = useMemo(() => {
    const where = getEnumFilter(filter, debouncedSearch, ownership)
    return shadowedIds.length ? { ...where, idNotIn: shadowedIds } : where
  }, [debouncedSearch, filter, ownership, shadowedIds])

  const shadowedIdsKey = shadowedIds.join(',')

  const { enums, isLoading, paginationMeta } = useCustomTypeEnumsPaginated({
    pagination,
    where: whereFilter,
    orderBy,
    enabled: isShadowingResolved,
  })

  const { mutateAsync: deleteEnum, isPending: isDeleting } = useDeleteCustomTypeEnum()

  const handleCreateOpen = () => push({ create: 'true' })
  const handleEditOpen = useCallback((id: string) => push({ id }), [push])

  const resetPagination = useCallback(() => {
    setPagination((prev) => ({
      ...prev,
      page: 1,
      query: { ...prev.query, after: undefined, before: undefined },
    }))
  }, [setPagination])

  useEffect(() => {
    resetPagination()
  }, [debouncedSearch, filter, ownership, shadowedIdsKey, resetPagination])

  const handleDeleteConfirm = async () => {
    if (!enumToDelete) return
    try {
      await deleteEnum(enumToDelete.id)
      successNotification({ title: 'Enum Deleted' })
      setEnumToDelete(null)
    } catch (err) {
      errorNotification({ title: 'Error deleting', description: parseErrorMessage(err) })
    }
  }

  const userIds = useMemo(() => {
    if (!enums.length) return []
    const ids = new Set<string>()
    enums.forEach((e) => {
      if (e.createdBy) ids.add(e.createdBy)
      if (e.updatedBy) ids.add(e.updatedBy)
    })
    return Array.from(ids)
  }, [enums])

  const { userMap, tokenMap } = useAuthorMaps(userIds)

  const { columns, mappedColumns } = useGetCustomEnumColumns({
    onEdit: handleEditOpen,
    onDelete: (id) => {
      const item = enums.find((e) => e.id === id)
      if (item) setEnumToDelete({ id: item.id, name: item.name })
    },
    userMap,
    tokenMap,
    canEditEnum,
    showTypeColumn: ownership === 'all',
  })

  return (
    <>
      <TableEmptyStateProvider
        noun="enum"
        searchTerm={searchValue}
        onSearchChange={setSearchValue}
        extraFilterCount={ownership === DEFAULT_ENUM_OWNERSHIP ? 0 : 1}
        onClearExtraFilters={() => setOwnership(DEFAULT_ENUM_OWNERSHIP)}
      >
        <div className="flex flex-wrap items-center gap-3 mb-4 w-full">
          <Input
            icon={isLoading ? <LoaderCircle className="animate-spin" size={16} /> : <SearchIcon size={16} />}
            placeholder="Search enums..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.currentTarget.value)}
            variant="searchTable"
          />

          <SearchableSingleSelect
            className="w-[300px]"
            ariaLabel="Enum type"
            triggerClassName="h-8 bg-card"
            value={filter}
            options={ENUM_GROUP_OPTIONS}
            onChange={setFilter}
            renderOption={renderEnumGroupOption}
            substringSearch
          />

          <Tabs panelless value={ownership} onValueChange={(value) => isEnumOwnership(value) && setOwnership(value)} variant="solid">
            <TabsList className="w-fit" aria-label="Enum ownership">
              {ENUM_OWNERSHIPS.map((value) => (
                <TabsTrigger key={value} value={value}>
                  {ENUM_OWNERSHIP_MAP[value].label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <div className="flex grow items-center justify-end gap-3">
            <ColumnVisibilityMenu mappedColumns={mappedColumns} columnVisibility={columnVisibility} setColumnVisibility={setColumnVisibility} storageKey={TableKeyEnum.CUSTOM_ENUMS} />

            {canCreateEnum && (
              <Button className="gap-2" onClick={handleCreateOpen} icon={<SquarePlus />} iconPosition="left" {...tableActionAnchor(ObjectTypes.CUSTOM_TYPE_ENUM, 'create')}>
                Create Enum
              </Button>
            )}
          </div>
        </div>

        <div className="rounded-xl border bg-card overflow-hidden">
          <DataTable
            columns={columns}
            data={enums}
            loading={isLoading || !isShadowingResolved}
            pagination={pagination}
            onPaginationChange={setPagination}
            paginationMeta={paginationMeta}
            tableKey={TableKeyEnum.CUSTOM_ENUMS}
            columnVisibility={columnVisibility}
            setColumnVisibility={setColumnVisibility}
            sortFields={CUSTOM_ENUMS_SORT_FIELDS}
            onSortChange={setOrderBy}
            sorting={orderBy}
            noDataMarkup={<TableEmptyState />}
          />
        </div>
      </TableEmptyStateProvider>

      <CreateEnumSheet resetPagination={resetPagination} filter={filter} />

      <ConfirmationDialog
        open={!!enumToDelete}
        onOpenChange={(open) => !open && setEnumToDelete(null)}
        title="Delete Enum Value"
        description={`Are you sure you want to delete "${enumToDelete?.name}"?`}
        confirmationText={isDeleting ? 'Deleting...' : 'Delete'}
        onConfirm={handleDeleteConfirm}
      />
    </>
  )
}

export default CustomEnumsTab
