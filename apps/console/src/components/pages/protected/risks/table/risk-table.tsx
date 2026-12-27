'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import React, { use, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getRiskColumns, linkedControlsColumn } from '@/components/pages/protected/risks/table/columns.tsx'
import { DEFAULT_PAGINATION } from '@/constants/pagination.ts'
import { ExportExportFormat, ExportExportType, OrderDirection, RiskOrderField, type RiskWhereInput } from '@repo/codegen/src/schema.ts'
import { type VisibilityState } from '@theopenlane/ui/table-types'
import { useDebounce } from '@uidotdev/usehooks'
import { useRisks } from '@/lib/graphql-hooks/risk'
import { PageHeading } from '@theopenlane/ui/page-heading'
import RisksTableToolbar from '@/components/pages/protected/risks/table/risks-table-toolbar.tsx'
import { DataTable } from '@theopenlane/ui/data-table'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { mapRiskFilterKey, RISKS_SORT_FIELDS } from '@/components/pages/protected/risks/table/table-config.ts'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { canEdit } from '@/lib/authz/utils.ts'
import useFileExport from '@/components/shared/export/use-file-export.ts'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { whereGenerator } from '@/components/shared/table-filter/where-generator'
import { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu.tsx'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { useStorageSearch } from '@/hooks/useStorageSearch'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useSession } from 'next-auth/react'
import { useModuleAccess } from '@/lib/subscription-plan/hooks/use-module-access'
import { getIncludeVars } from '@/components/shared/crud-base/columns/get-include-vars'
import { getExportFields } from '@/components/shared/crud-base/columns/get-export-fields'
import { useSelectColumnVisibility } from '@/components/shared/column-visibility-menu/use-select-column-visibility'

const RiskTable: React.FC = () => {
  const router = useRouter()
  const { convertToReadOnly } = usePlateEditor()

  const [searchQuery, setSearchQuery] = useStorageSearch(ObjectTypes.RISK)
  const [filters, setFilters] = useState<RiskWhereInput | null>(null)
  const [selectedRisks, setSelectedRisks] = useState<{ id: string }[]>([])
  const { setCrumbs } = use(BreadcrumbContext)
  const { data: permission } = useOrganizationRoles()
  const { data: session } = useSession()
  const { handleExport } = useFileExport()
  const [orderBy, setOrderBy] = useOrgTableSort(TableKeyEnum.RISK, RiskOrderField, [
    {
      field: RiskOrderField.name,
      direction: OrderDirection.ASC,
    },
  ])

  const defaultVisibility: VisibilityState = {
    id: false,
    businessCosts: false,
    details: false,
    impact: false,
    likelihood: false,
    residualImpact: false,
    residualLikelihood: false,
    mitigation: false,
    updatedAt: false,
    updatedBy: false,
    createdAt: false,
    createdBy: false,
    delegateName: false,
    controls: false,
  }

  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.RISK, defaultVisibility))

  const debouncedSearch = useDebounce(searchQuery, 300)
  const searching = searchQuery !== debouncedSearch

  const where = useMemo(() => {
    const result = whereGenerator<RiskWhereInput>(filters, mapRiskFilterKey)

    const merged = { ...result }

    if (debouncedSearch) {
      merged.and = [...(merged.and || []), { or: [{ nameContainsFold: debouncedSearch }, { detailsContainsFold: debouncedSearch }] }]
    }

    return merged
  }, [filters, debouncedSearch])

  const orderByFilter = useMemo(() => {
    return orderBy || undefined
  }, [orderBy])

  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.RISK, {
    restorePage: { where, orderBy: orderByFilter, ready: filters !== null },
  })

  const { hasObjectType } = useModuleAccess()
  const hasControlAccess = hasObjectType(ObjectTypes.CONTROL) && hasObjectType(ObjectTypes.SUBCONTROL)
  const includeVars = useMemo(() => getIncludeVars(hasControlAccess ? [linkedControlsColumn] : [], columnVisibility), [hasControlAccess, columnVisibility])

  const { risks, paginationMeta, isError, error } = useRisks({
    where,
    orderBy: orderByFilter,
    pagination,
    includeVars,
    enabled: !!filters,
  })

  const userIds = useMemo(() => {
    if (!risks) return []
    const ids = new Set<string>()
    risks.forEach((task) => {
      if (task.createdBy) ids.add(task.createdBy)
      if (task.updatedBy) ids.add(task.updatedBy)
    })
    return Array.from(ids)
  }, [risks])

  const { userMap, tokenMap, isLoading: fetchingUsers } = useAuthorMaps(userIds)

  const isEditAllowed = canEdit(permission?.roles, session)

  const { columns, mappedColumns } = useMemo(
    () => getRiskColumns({ userMap, tokenMap, convertToReadOnly, selectedRisks, setSelectedRisks, isEditAllowed, showLinkedControls: hasControlAccess }),
    [userMap, tokenMap, convertToReadOnly, selectedRisks, isEditAllowed, hasControlAccess],
  )

  const effectiveColumnVisibility = useSelectColumnVisibility(columnVisibility, isEditAllowed)

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Exposure', href: '/exposure/overview' },
      { label: 'Risks', href: '/exposure/risks' },
    ])
  }, [setCrumbs])

  useQueryErrorNotification({ error, description: 'Failed to load risks' })

  const handleCreateNew = async () => {
    router.push(`/exposure/risks/create`)
  }

  const handleExportFile = () => {
    if (!risks || risks.length === 0) {
      return
    }

    handleExport({
      exportType: ExportExportType.RISK,
      filters: JSON.stringify(where),
      fields: getExportFields(columns, columnVisibility),
      format: ExportExportFormat.CSV,
    })
  }

  const handleClearSelectedControls = () => {
    setSelectedRisks([])
  }

  return (
    <>
      <PageHeading heading="Risks" />

      <TableEmptyStateProvider noun="risk" searchTerm={searchQuery} onSearchChange={setSearchQuery}>
        <RisksTableToolbar
          handleCreateNew={handleCreateNew}
          searchTerm={searchQuery}
          setSearchTerm={setSearchQuery}
          searching={searching}
          onFilterChange={setFilters}
          handleExport={handleExportFile}
          columnVisibility={columnVisibility}
          setColumnVisibility={setColumnVisibility}
          mappedColumns={mappedColumns}
          exportEnabled={(risks?.length ?? 0) > 0}
          handleClearSelectedControls={handleClearSelectedControls}
          selectedRisks={selectedRisks}
          setSelectedRisks={setSelectedRisks}
          canEdit={canEdit}
          permission={permission}
          hasControlAccess={hasControlAccess}
        />
        <DataTable
          sortFields={RISKS_SORT_FIELDS}
          onSortChange={setOrderBy}
          columns={columns}
          data={risks || []}
          rowHref={(row) => `/exposure/risks/${row.id}`}
          loading={fetchingUsers || (!risks && !isError)}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          columnVisibility={effectiveColumnVisibility}
          setColumnVisibility={setColumnVisibility}
          sorting={orderBy}
          tableKey={TableKeyEnum.RISK}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </>
  )
}

export default RiskTable
