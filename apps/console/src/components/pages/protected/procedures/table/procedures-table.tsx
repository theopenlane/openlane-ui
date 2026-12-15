'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { useRouter } from 'next/navigation'
import { DataTable } from '@theopenlane/ui/data-table'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import React, { use, useEffect, useMemo, useState } from 'react'
import { ExportExportFormat, ExportExportType, type Maybe, OrderDirection, ProcedureDocumentStatus, ProcedureOrderField, type ProcedureWhereInput } from '@repo/codegen/src/schema'
import { getProceduresColumns } from '@/components/pages/protected/procedures/table/columns.tsx'
import ProceduresTableToolbar from '@/components/pages/protected/procedures/table/procedures-table-toolbar.tsx'
import { PROCEDURES_SORTABLE_FIELDS } from '@/components/pages/protected/procedures/table/table-config.ts'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useProcedures } from '@/lib/graphql-hooks/procedure'
import { useDebounce } from '@uidotdev/usehooks'
import { type ColumnDef, type RowData, type VisibilityState } from '@theopenlane/ui/table-types'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { canEdit } from '@/lib/authz/utils.ts'
import useFileExport, { type TExportMetadata } from '@/components/shared/export/use-file-export.ts'
import usePdfExportDialog from '@/components/shared/export/use-pdf-export-dialog.tsx'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { whereGenerator } from '@/components/shared/table-filter/where-generator'
import { mapProceduresFilterKey } from './table-config'
import { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu.tsx'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { useStorageSearch } from '@/hooks/useStorageSearch'
import { useGetCustomTypeEnums } from '@/lib/graphql-hooks/custom-type-enum'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { objectToSnakeCase } from '@/utils/strings'
import { useSession } from 'next-auth/react'
import { useSelectColumnVisibility } from '@/components/shared/column-visibility-menu/use-select-column-visibility'

export const ProceduresTable = () => {
  const router = useRouter()
  const { data: session } = useSession()
  const [filters, setFilters] = useState<ProcedureWhereInput | null>(null)
  const [memberIds, setMemberIds] = useState<(Maybe<string> | undefined)[] | null>(null)
  const [searchTerm, setSearchTerm] = useStorageSearch(ObjectTypes.PROCEDURE)
  const { setCrumbs } = use(BreadcrumbContext)
  const { data: permission } = useOrganizationRoles()
  const { handleExport } = useFileExport()
  const [orderBy, setOrderBy] = useOrgTableSort(TableKeyEnum.PROCEDURE, ProcedureOrderField, [
    {
      field: ProcedureOrderField.name,
      direction: OrderDirection.ASC,
    },
  ])

  const debouncedSearch = useDebounce(searchTerm, 300)

  const where = useMemo(() => {
    const result = whereGenerator<ProcedureWhereInput>(filters, mapProceduresFilterKey)

    const hasStatusCondition = (obj: ProcedureWhereInput): boolean => {
      if ('status' in obj || 'statusNEQ' in obj || 'statusIn' in obj || 'statusNotIn' in obj) return true
      if (Array.isArray(obj.and) && obj.and.some(hasStatusCondition)) return true
      if (Array.isArray(obj.or) && obj.or.some(hasStatusCondition)) return true
      return false
    }

    if (!hasStatusCondition(result)) {
      result.statusNotIn = [ProcedureDocumentStatus.ARCHIVED]
    }

    const merged = { ...result }

    if (debouncedSearch) {
      merged.and = [...(merged.and || []), { or: [{ nameContainsFold: debouncedSearch }, { detailsContainsFold: debouncedSearch }] }]
    }

    return merged
  }, [filters, debouncedSearch])

  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.PROCEDURE, {
    restorePage: { where, orderBy, ready: filters !== null },
  })

  const { procedures, error, isLoading: fetching, paginationMeta } = useProcedures({ where, orderBy, pagination, enabled: !!filters })
  const { userMap, tokenMap } = useAuthorMaps(memberIds ?? [])
  const [selectedProcedures, setSelectedProcedures] = useState<{ id: string }[]>([])
  const defaultVisibility: VisibilityState = {
    id: false,
    approvalRequired: false,
    approver: false,
    delegate: false,
    procedureKindName: false,
    reviewDue: false,
    reviewFrequency: false,
    revision: false,
    status: true,
    tags: false,
    createdAt: false,
    createdBy: false,
    linkedPolicies: false,
    linkedControls: false,
  }

  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.PROCEDURE, defaultVisibility))

  const { enumOptions } = useGetCustomTypeEnums({
    where: {
      objectType: objectToSnakeCase(ObjectTypes.PROCEDURE),
      field: 'kind',
    },
  })

  const { columns, mappedColumns } = getProceduresColumns({ userMap, tokenMap, selectedProcedures, setSelectedProcedures, enumOptions })

  const handleCreateNew = async () => {
    router.push(`/procedures/create`)
  }

  function isVisibleColumn<T extends RowData>(col: ColumnDef<T>): col is ColumnDef<T> & { accessorKey: string; header: string } {
    return 'accessorKey' in col && typeof col.accessorKey === 'string' && typeof col.header === 'string' && columnVisibility[col.accessorKey] !== false
  }

  const hasExportableProcedures = !!procedures && procedures.length > 0

  const exportProcedures = (format: ExportExportFormat, exportMetadata?: TExportMetadata) => {
    if (!hasExportableProcedures) {
      return
    }

    handleExport({
      exportType: ExportExportType.PROCEDURE,
      filters: JSON.stringify(where),
      fields: format === ExportExportFormat.PDF ? null : columns.filter(isVisibleColumn).map((item) => (item.meta as { exportPrefix?: string })?.exportPrefix ?? item.accessorKey),
      format,
      exportMetadata,
    })
  }

  const { openPdfExportDialog, pdfExportDialog } = usePdfExportDialog({
    onExport: (exportMetadata) => exportProcedures(ExportExportFormat.PDF, exportMetadata),
  })

  const handleExportFile = (format: ExportExportFormat = ExportExportFormat.CSV) => {
    if (!hasExportableProcedures) {
      return
    }

    if (format === ExportExportFormat.PDF) {
      openPdfExportDialog()
      return
    }

    exportProcedures(format)
  }

  const effectiveColumnVisibility = useSelectColumnVisibility(columnVisibility, canEdit(permission?.roles, session))

  useEffect(() => {
    if (procedures.length > 0 && !memberIds) {
      const userIds = [...new Set(procedures.flatMap((item) => [item.createdBy, item.updatedBy]))]
      setMemberIds(userIds)
    }
  }, [procedures, memberIds, filters])

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Compliance', href: '/programs' },
      { label: 'Procedures', href: '/procedures' },
    ])
  }, [setCrumbs])

  useQueryErrorNotification({ error, description: 'Failed to load procedures' })

  const handleClearSelectedProcedures = () => {
    setSelectedProcedures([])
  }

  return (
    <>
      <TableEmptyStateProvider noun="procedure" searchTerm={searchTerm} onSearchChange={setSearchTerm}>
        <ProceduresTableToolbar
          className="my-5"
          searching={fetching}
          handleCreateNew={handleCreateNew}
          setFilters={setFilters}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          handleExport={handleExportFile}
          mappedColumns={mappedColumns}
          columnVisibility={columnVisibility}
          setColumnVisibility={setColumnVisibility}
          exportEnabled={hasExportableProcedures}
          handleClearSelectedProcedures={handleClearSelectedProcedures}
          selectedProcedures={selectedProcedures}
          setSelectedProcedures={setSelectedProcedures}
          canEdit={canEdit}
          permission={permission}
        />

        {pdfExportDialog}

        <DataTable
          sortFields={PROCEDURES_SORTABLE_FIELDS}
          onSortChange={setOrderBy}
          columns={columns}
          data={procedures}
          rowHref={(row) => `/procedures/${row.id}/view`}
          loading={fetching}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          columnVisibility={effectiveColumnVisibility}
          setColumnVisibility={setColumnVisibility}
          sorting={orderBy}
          tableKey={TableKeyEnum.PROCEDURE}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </>
  )
}
