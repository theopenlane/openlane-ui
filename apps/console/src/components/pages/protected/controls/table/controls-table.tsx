'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import React, { use, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useGetAllControls } from '@/lib/graphql-hooks/control'
import { DataTable } from '@theopenlane/ui/data-table'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { ControlControlStatus, ControlOrderField, type ControlWhereInput, ExportExportFormat, ExportExportType, OrderDirection } from '@repo/codegen/src/schema'

import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { HIDE_BELOW_1400, TOOLBAR_CONTAINER } from '@/constants/toolbar'
import ControlsTableToolbar from './controls-table-toolbar'
import { CONTROLS_SORT_FIELDS, getControlColumns } from './table-config'
import { useDebounce } from '@uidotdev/usehooks'
import { type VisibilityState } from '@theopenlane/ui/table-types'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { canEdit } from '@/lib/authz/utils.ts'
import { useSession } from 'next-auth/react'
import useFileExport from '@/components/shared/export/use-file-export.ts'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { whereGenerator } from '@/components/shared/table-filter/where-generator'
import { mapControlsFilterKey } from './table-config'
import { hasStatusCondition } from '@/components/shared/table-filter/has-status-condition'
import TabSwitcher from '@/components/shared/tab-switcher/tab-switcher.tsx'
import { TabSwitcherStorageKeys } from '@/components/shared/tab-switcher/tab-switcher-storage-keys.ts'
import { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu.tsx'
import { getIncludeVars } from '@/components/shared/crud-base/columns/get-include-vars'
import { getExportFields } from '@/components/shared/crud-base/columns/get-export-fields'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { useStorageSearch } from '@/hooks/useStorageSearch'
import { GLOBAL_ENUM_FIELD, useGetCustomTypeEnums } from '@/lib/graphql-hooks/custom-type-enum'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { objectToSnakeCase } from '@/utils/strings'
import { useSelectColumnVisibility } from '@/components/shared/column-visibility-menu/use-select-column-visibility'

type TControlsTableProps = {
  active: 'dashboard' | 'table'
  setActive: (tab: 'dashboard' | 'table') => void
}

const ControlsTable: React.FC<TControlsTableProps> = ({ active, setActive }) => {
  const { convertToReadOnly } = usePlateEditor()
  const searchParams = useSearchParams()
  const scanId = searchParams.get('scanId')
  const [filters, setFilters] = useState<ControlWhereInput | null>(null)
  const { setCrumbs } = use(BreadcrumbContext)
  const { data: permission } = useOrganizationRoles()
  const { data: session } = useSession()
  const { handleExport } = useFileExport()
  const [orderBy, setOrderBy] = useOrgTableSort(TableKeyEnum.CONTROL, ControlOrderField, [
    {
      field: ControlOrderField.ref_code,
      direction: OrderDirection.ASC,
    },
  ])

  const defaultVisibility: VisibilityState = {
    id: false,
    referenceID: false,
    auditorReferenceID: false,
    category: false,
    subcategory: false,
    source: false,
    controlOriginName: false,
    referenceFramework: false,
    delegate: false,
    responsibleParty: false,
    createdBy: false,
    createdAt: false,
    updatedBy: false,
    updatedAt: false,
    controlImplementationsDetails: false,
    desiredOutcome: false,
    linkedProcedures: false,
    linkedPolicies: false,
    associatedObjects: false,
    comments: false,
    title: false,
  }

  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.CONTROL, defaultVisibility))

  const [searchTerm, setSearchTerm] = useStorageSearch(ObjectTypes.CONTROL)
  const debouncedSearch = useDebounce(searchTerm, 300)
  const [selectedControls, setSelectedControls] = useState<{ id: string; refCode: string }[]>([])

  const { enumOptions } = useGetCustomTypeEnums({
    where: {
      objectType: objectToSnakeCase(ObjectTypes.CONTROL),
      field: 'kind',
    },
  })

  const { enumOptions: originOptions } = useGetCustomTypeEnums({
    where: { field: GLOBAL_ENUM_FIELD.controlOrigin },
  })

  const whereFilter = useMemo(() => {
    const result = whereGenerator<ControlWhereInput>(filters, mapControlsFilterKey)

    if (!hasStatusCondition(result)) {
      result.statusNEQ = ControlControlStatus.ARCHIVED
    }

    return result
  }, [filters])

  const whereWithSearch: ControlWhereInput = useMemo(() => {
    const baseWhere: ControlWhereInput = { ...whereFilter, ownerIDNEQ: '', isTrustCenterControl: false, ...(scanId ? { hasScansWith: [{ id: scanId }] } : {}) }

    if (!debouncedSearch) return baseWhere

    return {
      ...baseWhere,
      and: [
        ...(baseWhere.and || []),
        {
          or: [{ refCodeContainsFold: debouncedSearch }, { descriptionContainsFold: debouncedSearch }],
        },
      ],
    }
  }, [whereFilter, debouncedSearch, scanId])

  const effectiveColumnVisibility = useSelectColumnVisibility(columnVisibility, canEdit(permission?.roles, session))

  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.CONTROL, {
    restorePage: { where: whereWithSearch, orderBy, ready: filters !== null },
  })

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Compliance', href: '/programs' },
      { label: 'Controls', href: '/controls' },
    ])
  }, [setCrumbs])

  const includeVars = useMemo(
    () => getIncludeVars(getControlColumns({ convertToReadOnly, userMap: {}, selectedControls: [], setSelectedControls, enumOptions, originOptions }), columnVisibility),
    [convertToReadOnly, setSelectedControls, enumOptions, originOptions, columnVisibility],
  )

  const { controls, error, paginationMeta, isLoading, isFetching } = useGetAllControls({
    where: whereWithSearch,
    orderBy,
    pagination,
    includeVars,
    enabled: filters !== null,
  })

  useQueryErrorNotification({ error, description: 'Failed to load controls' })

  const userIds = useMemo(() => {
    if (!controls) return []
    const ids = new Set<string>()
    controls.forEach((task) => {
      if (task.createdBy) ids.add(task.createdBy)
      if (task.updatedBy) ids.add(task.updatedBy)
    })
    return Array.from(ids)
  }, [controls])

  const { userMap, tokenMap, isLoading: isLoadingAuthors } = useAuthorMaps(userIds)

  const columns = useMemo(
    () => getControlColumns({ convertToReadOnly, userMap, tokenMap, selectedControls, setSelectedControls, enumOptions, originOptions }),
    [convertToReadOnly, userMap, tokenMap, selectedControls, enumOptions, originOptions],
  )

  const mappedColumns: { accessorKey: string; header: string }[] = columns
    .filter((column): column is { accessorKey: string; header: string } => typeof column.header === 'string')
    .map((column) => ({
      accessorKey: column.accessorKey,
      header: column.header,
    }))

  const handleExportFile = async () => {
    if (!controls || controls.length === 0) {
      return
    }

    handleExport({
      exportType: ExportExportType.CONTROL,
      filters: JSON.stringify(whereFilter),
      fields: getExportFields(columns, columnVisibility),
      format: ExportExportFormat.CSV,
    })
  }

  const handleClearSelectedControls = () => {
    setSelectedControls([])
  }

  return (
    <div>
      <div className={`${TOOLBAR_CONTAINER} flex justify-between items-center`}>
        <div className="flex items-center gap-4">
          <h1 className="text-2xl tracking-[-0.056rem] text-header">Controls</h1>
          <TabSwitcher active={active} setActive={setActive} storageKey={TabSwitcherStorageKeys.CONTROL} labelClassName={HIDE_BELOW_1400} />
        </div>
      </div>
      <TableEmptyStateProvider noun="control" searchTerm={searchTerm} onSearchChange={setSearchTerm}>
        <ControlsTableToolbar
          handleExport={handleExportFile}
          handleClearSelectedControls={handleClearSelectedControls}
          onFilterChange={setFilters}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          columnVisibility={columnVisibility}
          setColumnVisibility={setColumnVisibility}
          mappedColumns={mappedColumns}
          exportEnabled={controls && controls.length > 0}
          selectedControls={selectedControls}
          setSelectedControls={setSelectedControls}
          permission={permission}
          canEdit={canEdit}
        />
        <DataTable
          columns={columns}
          data={controls}
          sorting={orderBy}
          rowHref={(row) => `/controls/${row.id}`}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          sortFields={CONTROLS_SORT_FIELDS}
          onSortChange={setOrderBy}
          columnVisibility={effectiveColumnVisibility}
          setColumnVisibility={setColumnVisibility}
          loading={isLoadingAuthors || isLoading || isFetching}
          tableKey={TableKeyEnum.CONTROL}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </div>
  )
}

export default ControlsTable
