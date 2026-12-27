'use client'

import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { toHumanLabel, toLowerLabel } from '@/utils/strings'
import React, { useEffect, useMemo, useState, useCallback } from 'react'
import { ExportExportFormat, type ExportExportType, OrderDirection } from '@repo/codegen/src/schema'
import { type ZodObject, type ZodRawShape } from 'zod'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { type ColumnDef, type VisibilityState } from '@theopenlane/ui/table-types'
import { useDebounce } from '@uidotdev/usehooks'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext.tsx'
import { canEdit } from '@/lib/authz/utils.ts'
import useFileExport from '@/components/shared/export/use-file-export.ts'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { identityFilterKey, whereGenerator } from '@/components/shared/table-filter/where-generator'
import { type TFilterState } from '@/components/shared/table-filter/filter-storage'
import { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu.tsx'
import { useSelectColumnVisibility } from '@/components/shared/column-visibility-menu/use-select-column-visibility'
import { type SortCondition } from '@theopenlane/ui/data-table'
import { useStorageSearch } from '@/hooks/useStorageSearch'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { type ObjectNames, type ObjectTypes } from '@repo/codegen/src/type-names'
import { useRouter, useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { type FieldValues, type UseFormReturn } from 'react-hook-form'
import { GenericDetailsSheet, type GenericDetailsSheetConfig } from '@/components/shared/crud-base/generic-sheet'
import { TabbedDetailView } from '@/components/shared/crud-base/tabbed-detail-view'
import { StepDialog } from '@/components/shared/crud-base/step-dialog'
import { GenericTableToolbar } from '@/components/shared/crud-base/table/table-toolbar'
import { type ResponsibilityFieldsMap, type TBulkEditAssociations } from '@/components/shared/crud-base/dialog/bulk-edit'
import { GROUP_BY_PARAM, type TGroupByControl } from '@/components/shared/crud-base/table/group-by-select'
import { DEFAULT_GROUP_ORDER, type TGroupByConfig, type TGroupOrder } from '@/components/shared/crud-base/table/grouped-table'
import { useSmartRouter } from '@/hooks/useSmartRouter'
import { type TableKeyValue } from '@theopenlane/ui/table-key'
import { type TAccessRole, type TPermissionData } from '@/types/authz'
import { type FilterField, type WhereInputKey } from '@/types'
import { type TQuickFilter } from '@/components/shared/table-filter/table-filter-helper'
import { type User } from '@repo/codegen/src/schema'
import { type AuthorToken } from '@/lib/authors'
import { MergeModeProvider } from '@/components/shared/merge-records/merge-mode-context'
import type { BulkDeletePayload, BulkUpdatePayload, ViewEditMode, CreateMode, TCreateOption } from './types'
import { type Session } from 'next-auth'

type TOrderByInput = { field: string; direction?: OrderDirection }[] | undefined
type TOrderFieldEnum<TField> = Record<string, TField> | TField[]

export type CustomEnumOption = { label: string; value: string }
export type EnumOptionsGeneric<T extends string = string> = Record<T, CustomEnumOption[]>
export type EnumCreateHandlers = Partial<Record<string, (value: string) => Promise<void>>>

export type ColumnOptions = {
  userMap: Record<string, User>
  tokenMap?: Record<string, AuthorToken>
  convertToReadOnly?: (data: string, padding?: number, style?: React.CSSProperties) => React.JSX.Element
  selectedItems: { id: string }[]
  setSelectedItems: React.Dispatch<React.SetStateAction<{ id: string }[]>>
}

export interface TTableProps<TWhereInput> {
  ref?: React.Ref<HTMLDivElement>
  onSortChange?: (sortCondition: TOrderByInput) => void
  pagination: TPagination
  onPaginationChange: (pagination: TPagination) => void
  whereFilter: TWhereInput | null
  orderByFilter: TOrderByInput | undefined
  columnVisibility?: VisibilityState
  setColumnVisibility: React.Dispatch<React.SetStateAction<VisibilityState>>
  onHasChange?: (hasItems: boolean) => void
  selectedItems: { id: string }[]
  setSelectedItems: React.Dispatch<React.SetStateAction<{ id: string }[]>>
  canEdit: (accessRole: TAccessRole[] | undefined, session?: Session | null) => boolean
  permission: TPermissionData | undefined
  defaultSorting: SortCondition<string>[]
  onRowClick?: (item: { id: string }) => void
  rowHref?: (item: { id: string }) => string
}

interface GenericTablePageBaseConfig<TEntity extends { id: string }, TFormData extends FieldValues, TUpdateInput extends object, TWhereInput, TOrderField extends string, TSheetEntity = TEntity> {
  // Entity configuration
  objectType: ObjectTypes
  objectName: ObjectNames
  displayName?: string
  displayNamePlural?: string

  // Table configuration
  tableKey: TableKeyValue
  exportType?: ExportExportType

  orderFieldEnum: TOrderFieldEnum<TOrderField>
  defaultSorting: SortCondition<TOrderField>[]

  defaultVisibility: VisibilityState
  filterFields?: FilterField[] | undefined
  mapFilterKey?: (key: string, value: unknown) => TWhereInput
  transformFilters?: (filters: TWhereInput) => TWhereInput
  quickFilters?: TQuickFilter[]
  searchFields?: WhereInputKey<TWhereInput>[]
  buildSearchWhere?: (term: string) => TWhereInput[]

  // Breadcrumbs
  breadcrumbs: Array<{ label: string; href: string }>

  // Form
  form: UseFormReturn<TFormData>

  // Columns
  getColumns: (params: ColumnOptions) => ColumnDef<TEntity>[]

  // Table Component
  TableComponent: React.ComponentType<TTableProps<TWhereInput>>

  // Toolbar Component
  ToolbarComponent?: React.ComponentType<{
    onFilterChange: (filters: TWhereInput | null) => void
    handleClearSelected: () => void
    handleExport?: () => void
    mappedColumns: Array<{ accessorKey: string; header: string; meta?: { exportPrefix?: string } }>
    columnVisibility: VisibilityState
    setColumnVisibility: React.Dispatch<React.SetStateAction<VisibilityState>>
    searchTerm: string
    setSearchTerm: (term: string) => void
    searching: boolean
    canEdit: (roles: TAccessRole[], session?: Session | null) => boolean
    permission: TPermissionData | undefined
    selectedItems: { id: string }[]
    setSelectedItems: React.Dispatch<React.SetStateAction<{ id: string }[]>>
    bulkEditFormSchema?: ZodObject<ZodRawShape>
    enumOpts?: EnumOptionsGeneric
    responsibilityFields?: ResponsibilityFieldsMap
    createMode?: CreateMode
    hideCreate?: boolean
    createPermission?: TAccessRole
    additionalActiveFilterCount?: number
    defaultFilterValues?: TFilterState
    quickFilters?: TQuickFilter[]
    groupBy?: TGroupByControl
  }>

  // View/Create mode configuration
  viewEditMode?: ViewEditMode<TSheetEntity, TUpdateInput>
  createMode?: CreateMode
  createOptions?: TCreateOption[]

  // Bulk operations
  onBulkDelete: (ids: string[]) => Promise<BulkDeletePayload>
  onBulkEdit?: (ids: string[], data: TUpdateInput) => Promise<BulkUpdatePayload>
  bulkEditFormSchema?: ZodObject<ZodRawShape>
  bulkEditFieldLabels?: Record<string, string>
  bulkEditAssociations?: TBulkEditAssociations<TUpdateInput>
  enumOpts?: EnumOptionsGeneric
  responsibilityFields?: ResponsibilityFieldsMap
  beforeTable?: React.ReactNode
  additionalWhereFilter?: Partial<TWhereInput>
  defaultFilterValues?: TFilterState
  hideCreate?: boolean
  createPermission?: TAccessRole
  hideBreadcrumbs?: boolean
  emptyStateNouns?: { noun: string; pluralNoun: string }
  groupBy?: TGroupByConfig<TWhereInput>
}

type TDetailViewConfig<TFormData extends FieldValues, TSheetEntity, TUpdateInput extends object, TUpdateData, TCreateInput, TCreateData> =
  | { sheetConfig: Omit<GenericDetailsSheetConfig<TFormData, TSheetEntity, TUpdateInput, TUpdateData, TCreateInput, TCreateData>, 'form' | 'onClose'>; renderDetailView?: never }
  | { renderDetailView: (params: { id: string | null; isCreate: boolean; onClose: () => void }) => React.ReactNode; sheetConfig?: never }

export type GenericTablePageConfig<
  TEntity extends { id: string },
  TFormData extends FieldValues,
  TUpdateInput extends object,
  TUpdateData,
  TCreateInput,
  TCreateData,
  TWhereInput,
  TOrderField extends string,
  TSheetEntity = TEntity,
> = GenericTablePageBaseConfig<TEntity, TFormData, TUpdateInput, TWhereInput, TOrderField, TSheetEntity> &
  TDetailViewConfig<TFormData, TSheetEntity, TUpdateInput, TUpdateData, TCreateInput, TCreateData>

export function GenericTablePage<
  TEntity extends { id: string },
  TFormData extends FieldValues,
  TUpdateInput extends object,
  TUpdateData,
  TCreateInput,
  TCreateData,
  TWhereInput extends object,
  TOrderField extends string,
  TSheetEntity = TEntity,
>(config: GenericTablePageConfig<TEntity, TFormData, TUpdateInput, TUpdateData, TCreateInput, TCreateData, TWhereInput, TOrderField, TSheetEntity>) {
  const {
    objectType,
    displayName,
    displayNamePlural,
    tableKey,
    exportType,
    orderFieldEnum,
    defaultSorting,
    defaultVisibility,
    filterFields,
    mapFilterKey,
    transformFilters,
    quickFilters,
    searchFields,
    buildSearchWhere,
    breadcrumbs,
    form,
    getColumns,
    TableComponent,
    ToolbarComponent,
    sheetConfig,
    renderDetailView: renderCustomDetailView,
    viewEditMode,
    createMode,
    onBulkDelete,
    onBulkEdit,
  } = config

  const { beforeTable, additionalWhereFilter, defaultFilterValues } = config

  const router = useRouter()
  const searchParams = useSearchParams()
  const id = searchParams.get('id')
  const isCreate = searchParams.get('create') === 'true'
  const { replace: replaceParams } = useSmartRouter()
  const groupByParam = searchParams.get(GROUP_BY_PARAM)
  const activeGroupBy = config.groupBy?.options.find((option) => option.value === groupByParam) ?? null
  const [groupOrder, setGroupOrder] = useState<TGroupOrder>(DEFAULT_GROUP_ORDER)

  const [searchQuery, setSearchQuery] = useStorageSearch(objectType)
  const { setCrumbs } = React.use(BreadcrumbContext)
  const { handleExport } = useFileExport()

  const [filters, setFilters] = useState<TWhereInput | null>(null)
  const [filtersInitialized, setFiltersInitialized] = useState(() => !(filterFields && filterFields.length > 0))
  const [orderBy, setOrderBy] = useOrgTableSort(tableKey, orderFieldEnum, defaultSorting)
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(tableKey, defaultVisibility))
  const [selectedItems, setSelectedItems] = useState<{ id: string }[]>([])

  const { data: permission } = useOrganizationRoles()
  const { data: session } = useSession()
  const effectiveColumnVisibility = useSelectColumnVisibility(columnVisibility, canEdit(permission?.roles, session))

  const debouncedSearch = useDebounce(searchQuery, 300)
  const searching = searchQuery !== debouncedSearch

  const handleCloseSheet = () => {
    form.reset()

    const newSearchParams = new URLSearchParams(searchParams.toString())
    newSearchParams.delete('id')
    newSearchParams.delete('create')
    router.replace(`${window.location.pathname}?${newSearchParams.toString()}`)
  }

  const whereFilter = useMemo(() => {
    const result = filters ? (whereGenerator<TWhereInput>(transformFilters?.(filters) ?? filters, mapFilterKey ?? identityFilterKey) as Record<string, unknown>) : ({} as Record<string, unknown>)

    const merged = { ...result }

    const orClause: object[] = debouncedSearch ? [...(searchFields ?? []).map((field) => ({ [field]: debouncedSearch })), ...(buildSearchWhere?.(debouncedSearch) ?? [])] : []
    if (orClause.length > 0) {
      merged.and = [...((merged.and as unknown[]) || []), { or: orClause }]
    }

    if (additionalWhereFilter && Object.keys(additionalWhereFilter).length > 0) {
      Object.assign(merged, additionalWhereFilter)
    }

    if (Object.keys(merged).length === 0) return null

    return merged as TWhereInput
  }, [filters, mapFilterKey, transformFilters, debouncedSearch, searchFields, buildSearchWhere, additionalWhereFilter])

  const orderByFilter = useMemo(() => {
    return orderBy || undefined
  }, [orderBy])

  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, tableKey, {
    restorePage: { where: whereFilter, orderBy: orderByFilter, groupBy: activeGroupBy && { value: activeGroupBy.value, order: groupOrder }, ready: filtersInitialized },
  })

  useEffect(() => {
    if (!config.hideBreadcrumbs) {
      setCrumbs(breadcrumbs)
    }
  }, [setCrumbs, breadcrumbs, config.hideBreadcrumbs])

  const emptyUserMap = {}

  const mappedColumns = getColumns({
    userMap: emptyUserMap,
    selectedItems,
    setSelectedItems,
  })
    .filter(
      (
        column,
      ): column is ColumnDef<TEntity> & {
        accessorKey: string
        header: string
        meta?: { exportPrefix?: string }
      } => 'accessorKey' in column && typeof column.accessorKey === 'string' && 'header' in column && typeof column.header === 'string',
    )
    .map((column) => ({
      accessorKey: column.accessorKey,
      header: column.header,
      meta: column.meta,
    }))

  function isVisibleColumn(col: (typeof mappedColumns)[0]): boolean {
    return columnVisibility[col.accessorKey] !== false
  }

  const handleExportFile = async () => {
    if (!exportType) return

    handleExport({
      exportType,
      filters: JSON.stringify(whereFilter),
      fields: mappedColumns.filter(isVisibleColumn).map((item) => item.meta?.exportPrefix ?? item.accessorKey),
      format: ExportExportFormat.CSV,
    })
  }

  const handleClearSelected = () => {
    setSelectedItems([])
  }

  const groupByControl: TGroupByControl | undefined = config.groupBy && {
    options: config.groupBy.options,
    value: activeGroupBy?.value ?? null,
    onChange: (value) => {
      setSelectedItems([])
      setGroupOrder(DEFAULT_GROUP_ORDER)
      replaceParams({ [GROUP_BY_PARAM]: value })
    },
  }

  const handleFilterChange = useCallback((newFilters: TWhereInput | null) => {
    setFiltersInitialized(true)
    setFilters((prev) => (JSON.stringify(prev) !== JSON.stringify(newFilters) ? newFilters : prev))
  }, [])

  const handleSortChange = useCallback(
    (sortCondition: TOrderByInput) => {
      setOrderBy(
        (sortCondition ?? []).map((sc) => ({
          field: sc.field as TOrderField,
          direction: sc.direction ?? OrderDirection.ASC,
        })),
      )
    },
    [setOrderBy],
  )

  const emptyStateNouns = config.emptyStateNouns ?? {
    noun: toLowerLabel(displayName ?? toHumanLabel(objectType)),
    pluralNoun: displayNamePlural && toLowerLabel(displayNamePlural),
  }

  const ToolbarToUse = ToolbarComponent || GenericTableToolbar

  const resolvedViewMode = viewEditMode?.type ?? 'slideout'
  const resolvedCreateMode = createMode?.type ?? 'slideout'

  const rowHref = useMemo(() => {
    if (resolvedViewMode === 'full-page' && viewEditMode?.type === 'full-page') {
      const route = viewEditMode.route
      return (item: { id: string }) => `${route}/${item.id}`
    }
    return undefined
  }, [resolvedViewMode, viewEditMode])

  const fullPageRoute = viewEditMode?.type === 'full-page' ? viewEditMode.route : null

  useEffect(() => {
    if (id && !isCreate && fullPageRoute) router.replace(`${fullPageRoute}/${encodeURIComponent(id)}`)
  }, [id, isCreate, fullPageRoute, router])

  const tableProps: TTableProps<TWhereInput> = {
    orderByFilter,
    pagination,
    onPaginationChange: setPagination,
    whereFilter,
    onSortChange: handleSortChange,
    columnVisibility: effectiveColumnVisibility,
    setColumnVisibility,
    selectedItems,
    setSelectedItems,
    canEdit,
    defaultSorting,
    permission,
    rowHref,
  }

  const renderDetailView = () => {
    if (renderCustomDetailView) {
      return renderCustomDetailView({ id, isCreate, onClose: handleCloseSheet })
    }

    if (!sheetConfig) {
      return null
    }

    // Handle step-dialog create mode
    if (isCreate && resolvedCreateMode === 'step-dialog' && createMode?.type === 'step-dialog') {
      if (!sheetConfig.createMutation || !sheetConfig.buildPayload) return null
      return (
        <StepDialog<TFormData, TCreateInput, TCreateData>
          key="create-step-dialog"
          objectType={sheetConfig.objectType}
          form={form}
          steps={createMode.steps}
          title={createMode.title}
          dialogClassName={createMode.dialogClassName}
          createMutation={sheetConfig.createMutation}
          buildPayload={sheetConfig.buildPayload as (data: TFormData) => Promise<TCreateInput>}
          onClose={handleCloseSheet}
        />
      )
    }

    // Handle full-page create mode — create button navigates away, nothing to render
    if (isCreate && resolvedCreateMode === 'full-page') {
      return null
    }

    // Handle full-page view/edit mode — detail is on another route, nothing to render
    if (id && resolvedViewMode === 'full-page') {
      return null
    }

    // Handle tabbed view/edit mode
    if (id && resolvedViewMode === 'tabbed' && viewEditMode?.type === 'tabbed') {
      return (
        <TabbedDetailView<TFormData, TSheetEntity, TUpdateInput, TUpdateData, TCreateInput, TCreateData> key={id} onClose={handleCloseSheet} form={form} tabs={viewEditMode.tabs} {...sheetConfig} />
      )
    }

    // Default: slideout for both view/edit and create
    if (id || isCreate) {
      return <GenericDetailsSheet<TFormData, TSheetEntity, TUpdateInput, TUpdateData, TCreateInput, TCreateData> key={id || 'create'} onClose={handleCloseSheet} form={form} {...sheetConfig} />
    }

    return null
  }

  return (
    <MergeModeProvider>
      {beforeTable}
      <TableEmptyStateProvider {...emptyStateNouns} searchTerm={searchQuery} onSearchChange={setSearchQuery}>
        <ToolbarToUse
          entityType={objectType}
          displayName={displayName}
          displayNamePlural={displayNamePlural}
          onFilterChange={handleFilterChange}
          handleClearSelected={handleClearSelected}
          handleExport={exportType ? handleExportFile : undefined}
          mappedColumns={mappedColumns}
          columnVisibility={columnVisibility}
          setColumnVisibility={setColumnVisibility}
          filterFields={filterFields}
          quickFilters={quickFilters}
          searchTerm={searchQuery}
          setSearchTerm={setSearchQuery}
          searching={searching}
          canEdit={canEdit}
          permission={permission}
          selectedItems={selectedItems}
          setSelectedItems={setSelectedItems}
          onBulkDelete={onBulkDelete}
          onBulkEdit={onBulkEdit}
          bulkEditFormSchema={config.bulkEditFormSchema}
          bulkEditFieldLabels={config.bulkEditFieldLabels}
          bulkEditAssociations={config.bulkEditAssociations}
          enumOpts={config.enumOpts}
          storageKey={tableKey}
          responsibilityFields={config.responsibilityFields}
          createMode={createMode}
          createOptions={config.createOptions}
          hideCreate={config.hideCreate}
          createPermission={config.createPermission}
          additionalActiveFilterCount={additionalWhereFilter ? Object.values(additionalWhereFilter).filter((v) => v != null).length : 0}
          defaultFilterValues={defaultFilterValues}
          groupBy={groupByControl}
        />

        {filtersInitialized &&
          (activeGroupBy && config.groupBy ? (
            <activeGroupBy.Table
              key={activeGroupBy.value}
              countLabel={config.groupBy.countLabel}
              TableComponent={TableComponent}
              groupOrder={groupOrder}
              onGroupOrderChange={setGroupOrder}
              {...tableProps}
            />
          ) : (
            <TableComponent {...tableProps} />
          ))}
      </TableEmptyStateProvider>

      {renderDetailView()}
    </MergeModeProvider>
  )
}
