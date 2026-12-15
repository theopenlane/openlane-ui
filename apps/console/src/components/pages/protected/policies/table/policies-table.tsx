'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { DataTable } from '@theopenlane/ui/data-table'
import React, { use, useEffect, useMemo, useState } from 'react'
import { ExportExportFormat, ExportExportType, InternalPolicyDocumentStatus, InternalPolicyOrderField, type InternalPolicyWhereInput, OrderDirection } from '@repo/codegen/src/schema'
import PoliciesTableToolbar from '@/components/pages/protected/policies/table/policies-table-toolbar.tsx'
import { INTERNAL_POLICIES_SORT_FIELDS } from '@/components/pages/protected/policies/table/table-config.ts'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useDebounce } from '@uidotdev/usehooks'
import { useInternalPolicies } from '@/lib/graphql-hooks/internal-policy'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { getPoliciesColumns } from '@/components/pages/protected/policies/table/columns.tsx'
import { isUlid } from '@/lib/validators'
import { type ColumnDef, type RowData, type VisibilityState } from '@theopenlane/ui/table-types'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { canEdit } from '@/lib/authz/utils.ts'
import useFileExport, { type TExportMetadata } from '@/components/shared/export/use-file-export.ts'
import usePdfExportDialog from '@/components/shared/export/use-pdf-export-dialog.tsx'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { whereGenerator } from '@/components/shared/table-filter/where-generator'
import { mapPoliciesFilterKey } from './table-config'
import { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu.tsx'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { useStorageSearch } from '@/hooks/useStorageSearch'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { useGetCustomTypeEnums } from '@/lib/graphql-hooks/custom-type-enum'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { objectToSnakeCase } from '@/utils/strings'
import { useSession } from 'next-auth/react'
import { useSelectColumnVisibility } from '@/components/shared/column-visibility-menu/use-select-column-visibility'

export const PoliciesTable = () => {
  const [filters, setFilters] = useState<InternalPolicyWhereInput | null>(null)
  const [searchTerm, setSearchTerm] = useStorageSearch(ObjectTypes.INTERNAL_POLICY)
  const { setCrumbs } = use(BreadcrumbContext)
  const { data: session } = useSession()
  const { data: permission } = useOrganizationRoles()
  const { handleExport } = useFileExport()
  const [orderBy, setOrderBy] = useOrgTableSort(TableKeyEnum.INTERNAL_POLICY, InternalPolicyOrderField, [
    {
      field: InternalPolicyOrderField.name,
      direction: OrderDirection.ASC,
    },
  ])
  const debouncedSearch = useDebounce(searchTerm, 300)

  const { enumOptions } = useGetCustomTypeEnums({
    where: {
      objectType: objectToSnakeCase(ObjectTypes.INTERNAL_POLICY),
      field: 'kind',
    },
  })

  const where = useMemo(() => {
    const result = whereGenerator<InternalPolicyWhereInput>(filters, mapPoliciesFilterKey)

    const hasStatusCondition = (obj: InternalPolicyWhereInput): boolean => {
      if ('status' in obj || 'statusNEQ' in obj || 'statusIn' in obj || 'statusNotIn' in obj) return true
      if (Array.isArray(obj.and) && obj.and.some(hasStatusCondition)) return true
      if (Array.isArray(obj.or) && obj.or.some(hasStatusCondition)) return true
      return false
    }

    if (!hasStatusCondition(result)) {
      result.statusNotIn = [InternalPolicyDocumentStatus.ARCHIVED]
    }

    const merged = { ...result }

    if (debouncedSearch) {
      merged.and = [...(merged.and || []), { or: [{ nameContainsFold: debouncedSearch }, { detailsContainsFold: debouncedSearch }] }]
    }

    return merged
  }, [filters, debouncedSearch])

  const orderByFilter = useMemo(() => {
    return orderBy || undefined
  }, [orderBy])

  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.INTERNAL_POLICY, {
    restorePage: { where, orderBy: orderByFilter, ready: filters !== null },
  })

  const { policies, error, isLoading: fetching, paginationMeta } = useInternalPolicies({ where, orderBy: orderByFilter, pagination, enabled: !!filters })

  const memberIds = useMemo(() => {
    if (!policies || policies.length === 0) {
      return []
    }

    return [...new Set(policies.flatMap((item) => [item.createdBy, item.updatedBy]).filter((id): id is string => !!id && isUlid(id)))]
  }, [policies])

  const { userMap, tokenMap } = useAuthorMaps(memberIds)
  const [selectedPolicies, setSelectedPolicies] = useState<{ id: string }[]>([])
  const defaultVisibility: VisibilityState = {
    id: false,
    approvalRequired: false,
    approver: false,
    delegate: false,
    internalPolicyKindName: false,
    reviewDue: false,
    reviewFrequency: false,
    revision: false,
    status: true,
    tags: false,
    createdAt: false,
    createdBy: false,
    linkedProcedures: false,
    linkedControls: false,
  }

  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.INTERNAL_POLICY, defaultVisibility))

  const { columns, mappedColumns } = useMemo(() => getPoliciesColumns({ userMap, tokenMap, selectedPolicies, setSelectedPolicies, enumOptions }), [userMap, tokenMap, selectedPolicies, enumOptions])

  function isVisibleColumn<T extends RowData>(col: ColumnDef<T>): col is ColumnDef<T> & { accessorKey: string; header: string } {
    return 'accessorKey' in col && typeof col.accessorKey === 'string' && typeof col.header === 'string' && columnVisibility[col.accessorKey] !== false
  }

  const hasExportablePolicies = !!policies && policies.length > 0

  const exportPolicies = (format: ExportExportFormat, exportMetadata?: TExportMetadata) => {
    if (!hasExportablePolicies) {
      return
    }

    handleExport({
      exportType: ExportExportType.INTERNAL_POLICY,
      filters: JSON.stringify(where),
      fields: format === ExportExportFormat.PDF ? null : columns.filter(isVisibleColumn).map((item) => (item.meta as { exportPrefix?: string })?.exportPrefix ?? item.accessorKey),
      format,
      exportMetadata,
    })
  }

  const { openPdfExportDialog, pdfExportDialog } = usePdfExportDialog({
    onExport: (exportMetadata) => exportPolicies(ExportExportFormat.PDF, exportMetadata),
  })

  const handleExportFile = (format: ExportExportFormat = ExportExportFormat.CSV) => {
    if (!hasExportablePolicies) {
      return
    }

    if (format === ExportExportFormat.PDF) {
      openPdfExportDialog()
      return
    }

    exportPolicies(format)
  }

  useQueryErrorNotification({ error, description: 'Failed to load policies' })

  const effectiveColumnVisibility = useSelectColumnVisibility(columnVisibility, canEdit(permission?.roles, session))

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Compliance', href: '/programs' },
      { label: 'Policies', href: '/policies' },
    ])
  }, [setCrumbs])

  const handleClearSelectedPolicies = () => {
    setSelectedPolicies([])
  }

  return (
    <>
      <TableEmptyStateProvider noun="policy" searchTerm={searchTerm} onSearchChange={setSearchTerm}>
        <PoliciesTableToolbar
          searching={fetching}
          setFilters={setFilters}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          handleExport={handleExportFile}
          mappedColumns={mappedColumns}
          columnVisibility={columnVisibility}
          setColumnVisibility={setColumnVisibility}
          exportEnabled={hasExportablePolicies}
          handleClearSelectedPolicies={handleClearSelectedPolicies}
          selectedPolicies={selectedPolicies}
          setSelectedPolicies={setSelectedPolicies}
          canEdit={canEdit}
          permission={permission}
        />

        {pdfExportDialog}

        <DataTable
          sortFields={INTERNAL_POLICIES_SORT_FIELDS}
          onSortChange={setOrderBy}
          sorting={orderBy}
          columns={columns}
          data={policies}
          rowHref={(row) => `/policies/${row.id}/view`}
          loading={fetching}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          columnVisibility={effectiveColumnVisibility}
          setColumnVisibility={setColumnVisibility}
          tableKey={TableKeyEnum.INTERNAL_POLICY}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </>
  )
}
