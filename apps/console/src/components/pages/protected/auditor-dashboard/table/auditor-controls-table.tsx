'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import React, { useCallback, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { DataTable } from '@theopenlane/ui/data-table'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { Input } from '@theopenlane/ui/input'
import Menu from '@/components/shared/menu/menu.tsx'
import MenuItem from '@/components/shared/menu/menu-item'
import ExportMenuItem from '@/components/shared/export/export-menu-item'
import { SearchIcon, LoaderCircle, Download, Upload } from 'lucide-react'
import { useDebounce } from '@uidotdev/usehooks'
import { type VisibilityState } from '@theopenlane/ui/table-types'
import { type WhereCondition } from '@/types'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { ControlControlStatus, ControlOrderField, type ControlWhereInput, type EvidenceWhereInput, ExportExportFormat, ExportExportType } from '@repo/codegen/src/schema'
import { useGetAuditorDashboardControls } from '@/lib/graphql-hooks/control'
import { useStandardsSelect } from '@/lib/graphql-hooks/standard'
import { useGroupSelect } from '@/lib/graphql-hooks/group'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { whereGenerator } from '@/components/shared/table-filter/where-generator'
import { createStatusPredicate } from '@/components/shared/table-filter/allowed-statuses'
import { hasStatusCondition } from '@/components/shared/table-filter/has-status-condition'
import { TableFilter } from '@/components/shared/table-filter/table-filter'
import ColumnVisibilityMenu, { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu'
import CreateControlReviewSheet from '@/components/pages/protected/controls/quick-actions/create-control-review-sheet'
import ControlReviewSheet from '@/components/pages/protected/controls/control-review/control-review-sheet'
import EvidenceDetailsSheet from '@/components/pages/protected/evidence/evidence-details-sheet'
import RequestInfoSheet from './request-info-sheet'
import { ExportEvidenceDialog } from '@/components/pages/protected/evidence/dialog/export-evidence-dialog'
import { getControlReview, getControlLastReviewed } from '../utils/control-status'
import { getProgramScopedMappedControls } from '../utils/mapped-controls'
import { getIncludeVars } from '@/components/shared/crud-base/columns/get-include-vars'
import { getExportFields } from '@/components/shared/crud-base/columns/get-export-fields'
import { getAuditorDashboardColumns, getAuditorDashboardMappedColumns, type AuditorDashboardControlRow, type TOpenControlReview } from './columns'
import useFileExport from '@/components/shared/export/use-file-export'
import {
  AUDITOR_CONTROL_BASE_EXPORT_FIELDS,
  AUDITOR_DASHBOARD_BASELINE_STATUS_WHERE,
  AUDITOR_DASHBOARD_DEFAULT_FILTER_VALUES,
  AUDITOR_DASHBOARD_DEFAULT_SORT,
  AUDITOR_DASHBOARD_SORT_FIELDS,
  createAuditorControlsFilterMapper,
  getAuditorDashboardFilterFields,
  getAuditorDashboardQuickFilters,
} from './table-config'
import { IMPORT_ROUTES } from '@/components/shared/record-import/lib/import-routes'
import { useOpenImport } from '@/components/shared/record-import/lib/use-open-import'
import { ObjectTypes } from '@repo/codegen/src/type-names'

type AuditorControlsTableProps = {
  programId: string
  filters: WhereCondition | null
  onFiltersChange: (filters: WhereCondition) => void
}

export const AuditorControlsTable: React.FC<AuditorControlsTableProps> = ({ programId, filters, onFiltersChange }) => {
  const openImport = useOpenImport()
  const [orderBy, setOrderBy] = useOrgTableSort(TableKeyEnum.AUDITOR_DASHBOARD_CONTROLS, ControlOrderField, AUDITOR_DASHBOARD_DEFAULT_SORT)
  const [searchTerm, setSearchTerm] = useState('')
  const debouncedSearch = useDebounce(searchTerm, 300)
  const [startReviewControlId, setStartReviewControlId] = useState<string | null>(null)
  const [openReview, setOpenReview] = useState<TOpenControlReview | null>(null)
  const [requestInfoControl, setRequestInfoControl] = useState<{ id: string; refCode: string } | null>(null)
  const [isBulkDownloadEvidenceOpen, setIsBulkDownloadEvidenceOpen] = useState<boolean>(false)
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.AUDITOR_DASHBOARD_CONTROLS, {}))

  const queryClient = useQueryClient()
  const { data: permission } = useOrganizationRoles()
  const canCreateReview = !!permission?.roles?.includes(AccessEnum.CanCreateReview)

  const { standardOptions, isSuccess: isStandardsSuccess } = useStandardsSelect({ where: { hasControlsWith: [{ hasProgramsWith: [{ id: programId }] }] } })
  const { groupOptions, isSuccess: isGroupsSuccess } = useGroupSelect()

  const filterFields = useMemo(
    () => (isStandardsSuccess && isGroupsSuccess ? getAuditorDashboardFilterFields(standardOptions, groupOptions) : null),
    [standardOptions, groupOptions, isStandardsSuccess, isGroupsSuccess],
  )
  const quickFilters = useMemo(() => getAuditorDashboardQuickFilters(programId), [programId])

  const handleReviewSheetClose = useCallback(() => {
    setStartReviewControlId(null)
    setOpenReview(null)
    queryClient.invalidateQueries({ queryKey: ['auditor-dashboard-controls'] })
  }, [queryClient])

  const columns = useMemo(
    () =>
      getAuditorDashboardColumns({
        canCreateReview,
        onStartReview: setStartReviewControlId,
        onOpenReview: setOpenReview,
        onRequestInfo: setRequestInfoControl,
      }),
    [canCreateReview],
  )

  const mappedColumns = useMemo(() => getAuditorDashboardMappedColumns(columns), [columns])

  const includeVars = useMemo(() => getIncludeVars(columns, columnVisibility), [columns, columnVisibility])

  const programFrameworks = useMemo(() => new Set(standardOptions.map((option) => option.label).filter(Boolean)), [standardOptions])

  const where: ControlWhereInput = useMemo(() => {
    const generated = whereGenerator<ControlWhereInput>(filters, createAuditorControlsFilterMapper(programId))

    const base: ControlWhereInput = { hasProgramsWith: [{ id: programId }], ...generated }
    if (!hasStatusCondition(generated)) {
      base.and = [...(base.and ?? []), AUDITOR_DASHBOARD_BASELINE_STATUS_WHERE]
    }
    if (debouncedSearch) {
      base.and = [...(base.and ?? []), { or: [{ refCodeContainsFold: debouncedSearch }, { titleContainsFold: debouncedSearch }] }]
    }
    return base
  }, [programId, filters, debouncedSearch])

  const isStatusAllowed = useMemo(() => createStatusPredicate(where, Object.values(ControlControlStatus)), [where])

  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.AUDITOR_DASHBOARD_CONTROLS, {
    restorePage: { where, orderBy, ready: filters !== null },
  })

  const { controls, paginationMeta, isLoading, isFetching } = useGetAuditorDashboardControls({ programId, where, orderBy, pagination, includeVars, enabled: filters !== null })

  const rows = useMemo<AuditorDashboardControlRow[]>(
    () =>
      controls.map((control) => {
        const reviews = (control.reviews?.edges ?? []).flatMap((edge) => (edge?.node ? [{ id: edge.node.id, status: edge.node.status, reviewedAt: edge.node.reviewedAt }] : []))
        const evidenceItems = (control.evidence?.edges ?? []).flatMap((edge) => (edge?.node ? [edge.node] : []))
        const linkedPolicies = (control.internalPolicies?.edges ?? []).flatMap((edge) => (edge?.node ? [edge.node] : []))
        return {
          ...control,
          evidenceItems,
          linkedPolicies,
          mappedControls: getProgramScopedMappedControls({ relatedControls: control.relatedControls, controlId: control.id, programFrameworks, isStatusAllowed }),
          review: getControlReview(reviews),
          lastReviewed: getControlLastReviewed(reviews),
        }
      }),
    [controls, programFrameworks, isStatusAllowed],
  )

  const exportFilters = useMemo(() => JSON.stringify({ hasProgramsWith: [{ id: programId }] } satisfies EvidenceWhereInput), [programId])

  const { handleExport, isPending: isExporting } = useFileExport()

  const handleExportControls = () =>
    handleExport({
      exportType: ExportExportType.CONTROL,
      filters: JSON.stringify(where),
      fields: getExportFields(columns, columnVisibility, AUDITOR_CONTROL_BASE_EXPORT_FIELDS),
      format: ExportExportFormat.CSV,
    })

  return (
    <div className="flex flex-col gap-4">
      <TableEmptyStateProvider noun="control" searchTerm={searchTerm} onSearchChange={setSearchTerm}>
        <div className="flex items-center justify-between gap-4">
          <Input
            value={searchTerm}
            icon={isFetching ? <LoaderCircle className="animate-spin" size={16} /> : <SearchIcon size={16} />}
            placeholder="Search"
            className="max-w-xs"
            onChange={(event) => setSearchTerm(event.currentTarget.value)}
          />
          <div className="flex items-center gap-2">
            <Menu
              closeOnSelect={true}
              content={(close) => (
                <>
                  <MenuItem
                    icon={<Upload size={16} strokeWidth={2} />}
                    onSelect={() => {
                      close()
                      openImport(IMPORT_ROUTES[ObjectTypes.EVIDENCE])
                    }}
                  >
                    Bulk Evidence Request
                  </MenuItem>
                  <ExportMenuItem label="Export Controls" onExport={handleExportControls} onSelected={close} isExporting={isExporting} disabled={rows.length === 0} />
                  <MenuItem
                    icon={<Download size={16} strokeWidth={2} />}
                    onSelect={() => {
                      setIsBulkDownloadEvidenceOpen(true)
                      close()
                    }}
                  >
                    Bulk Download Evidence
                  </MenuItem>
                </>
              )}
            />
            <ExportEvidenceDialog filters={exportFilters} open={isBulkDownloadEvidenceOpen} onOpenChange={setIsBulkDownloadEvidenceOpen} />
            <ColumnVisibilityMenu mappedColumns={mappedColumns} columnVisibility={columnVisibility} setColumnVisibility={setColumnVisibility} storageKey={TableKeyEnum.AUDITOR_DASHBOARD_CONTROLS} />
            {filterFields && (
              <TableFilter
                filterFields={filterFields}
                onFilterChange={onFiltersChange}
                pageKey={TableKeyEnum.AUDITOR_DASHBOARD_CONTROLS}
                quickFilters={quickFilters}
                defaultFilterValues={AUDITOR_DASHBOARD_DEFAULT_FILTER_VALUES}
              />
            )}
          </div>
        </div>

        <DataTable
          columns={columns}
          data={rows}
          loading={isLoading}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          sorting={orderBy}
          sortFields={AUDITOR_DASHBOARD_SORT_FIELDS}
          onSortChange={setOrderBy}
          columnVisibility={columnVisibility}
          setColumnVisibility={setColumnVisibility}
          tableKey={TableKeyEnum.AUDITOR_DASHBOARD_CONTROLS}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>

      <CreateControlReviewSheet open={!!startReviewControlId} onOpenChange={(next) => !next && handleReviewSheetClose()} controlId={startReviewControlId ?? ''} programId={programId} />
      <ControlReviewSheet controlId={openReview?.controlId ?? ''} reviewId={openReview?.reviewId ?? null} onClose={handleReviewSheetClose} />
      <RequestInfoSheet controlId={requestInfoControl?.id ?? null} refCode={requestInfoControl?.refCode} onClose={() => setRequestInfoControl(null)} />
      <EvidenceDetailsSheet />
    </div>
  )
}
