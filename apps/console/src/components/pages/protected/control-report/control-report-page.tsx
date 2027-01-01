'use client'

import React, { use, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useOrganization } from '@/hooks/useOrganization'
import { useStandardsSelect } from '@/lib/graphql-hooks/standard'
import { useProgramSelect } from '@/lib/graphql-hooks/program'
import { useControlReports, useGetAllControls } from '@/lib/graphql-hooks/control'
import { ControlControlStatus, ProgramProgramStatus, type ControlWhereInput } from '@repo/codegen/src/schema'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { hasPermission } from '@/lib/authz/utils'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { ControlReportPageSkeleton } from './skeleton/control-report-page-skeleton'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { useGetGroupNames } from '@/lib/graphql-hooks/group'
import ReportToolbar from './report-toolbar'
import ReportBulkActionBar from './report-bulk-action-bar'
import ReportVirtualList from './report-virtual-list'
import ReportEmptyState from './report-empty-state'
import ReportLoadingIndicator from './report-loading-indicator'
import { getGridMinWidth } from './control-report-grid'
import { useReportSelection } from './use-report-selection'
import { useReportExpansion } from './use-report-expansion'
import { useReportSearch } from './use-report-search'
import { getOrgRelatedControls, getFrameworkRelatedControls } from './report-coverage'
import { QUERY_REPORT_FILTER_IDS, type ReportFilterId } from './report-filter-options'
import { controlOwnedByUserWhere } from '@/lib/control-where'
import { getOrganizationStorageItem, removeOrganizationStorageItem, setOrganizationStorageItem } from '@/lib/storage/organization-storage'
import { compareNatural } from '@/lib/sort'
import { pluralizeWithCount } from '@/utils/strings'
import { useSession } from 'next-auth/react'
import { organizationStandardsWhere } from '@/constants/standards'
import { useStorageSearch } from '@/hooks/useStorageSearch'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'

type TControlReportPageProps = {
  active: 'dashboard' | 'table'
  setActive: (tab: 'dashboard' | 'table') => void
}

const REPORT_STANDARD_KEY = 'control_report_selected_standard'
const REPORT_PROGRAMS_KEY = 'control_report_selected_programs'

const readStoredPrograms = (organizationId?: string): string[] => {
  try {
    const raw = getOrganizationStorageItem(REPORT_PROGRAMS_KEY, organizationId)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

const ControlReportPage: React.FC<TControlReportPageProps> = ({ active, setActive }) => {
  const { currentOrgId } = useOrganization()
  const { setCrumbs } = use(BreadcrumbContext)
  const [selectedStandard, setSelectedStandard] = useState<string>(() => getOrganizationStorageItem(REPORT_STANDARD_KEY, currentOrgId) ?? '')
  const [selectedPrograms, setSelectedPrograms] = useState<string[]>(() => readStoredPrograms(currentOrgId))
  const [searchTerm, setSearchTerm] = useStorageSearch(ObjectTypes.CONTROL_REPORT)
  const [isSelectionMode, setIsSelectionMode] = useState(false)
  const [reportFilters, setReportFilters] = useState<Set<ReportFilterId>>(() => new Set())
  const userSelectedStandardRef = useRef(false)

  const { data: permission } = useOrganizationRoles()
  const { data: session } = useSession()
  const createAllowed = hasPermission(permission?.roles, AccessEnum.CanCreateControl, session)

  const { standardOptions, isSuccess: isSuccessStandards } = useStandardsSelect({
    where: organizationStandardsWhere(currentOrgId),
    enabled: Boolean(currentOrgId),
  })

  const { programOptions, isSuccess: isSuccessPrograms } = useProgramSelect({
    where: { statusNEQ: ProgramProgramStatus.ARCHIVED },
  })

  const effectiveStandard = useMemo(() => {
    const selectedStandardIsAvailable = selectedStandard === 'CUSTOM' || standardOptions.some((option) => option.value === selectedStandard)
    if (selectedStandard && (!isSuccessStandards || selectedStandardIsAvailable)) return selectedStandard
    const neverSet = typeof window !== 'undefined' && getOrganizationStorageItem(REPORT_STANDARD_KEY, currentOrgId) === null
    if (neverSet && isSuccessStandards && standardOptions.length > 0) return standardOptions[0].value
    return ''
  }, [selectedStandard, isSuccessStandards, standardOptions, currentOrgId])

  const isCustomView = effectiveStandard === 'CUSTOM'

  const organizationControlsWhere: ControlWhereInput = useMemo(
    () => ({
      ownerIDNEQ: '',
      isTrustCenterControl: false,
    }),
    [],
  )

  const userId = session?.user?.userId ?? ''
  const isMyControlsFilterActive = reportFilters.has('MY_CONTROLS')
  const hasNarrowingFilters = selectedPrograms.length > 0 || [...reportFilters].some((filterId) => QUERY_REPORT_FILTER_IDS.has(filterId))

  const where: ControlWhereInput | undefined = useMemo(() => {
    const base: ControlWhereInput = {
      ...organizationControlsWhere,
      ...(isMyControlsFilterActive ? controlOwnedByUserWhere(userId) : {}),
      statusNotIn: [ControlControlStatus.ARCHIVED, ControlControlStatus.NOT_APPLICABLE],
    }

    if (selectedPrograms.length > 0) {
      base.hasProgramsWith = [{ idIn: selectedPrograms }]
    }

    if (!effectiveStandard) return base
    if (effectiveStandard === 'CUSTOM') {
      base.referenceFrameworkIsNil = true
      return base
    }

    base.standardIDIn = [effectiveStandard]
    return base
  }, [effectiveStandard, organizationControlsWhere, selectedPrograms, isMyControlsFilterActive, userId])

  const { data: organizationControlsData, isLoading: isLoadingOrganizationControls } = useGetAllControls({
    where: organizationControlsWhere,
    pagination: { page: 1, pageSize: 1, query: { first: 1 } },
    enabled: Boolean(currentOrgId),
  })

  const { data, loadedCount, totalCount, isLoading, isLoadingMore, isRefetching } = useControlReports({
    where,
    enabled: Boolean(currentOrgId) && (Boolean(effectiveStandard) || isSuccessStandards),
  })

  const sortedData = useMemo(() => {
    if (!data) return data
    const sorted = data.map((entry) => ({
      ...entry,
      controls: [...entry.controls].sort((a, b) => compareNatural(a.refCode, b.refCode)),
    }))
    return sorted.sort((a, b) => compareNatural(a.controls[0]?.refCode ?? '', b.controls[0]?.refCode ?? ''))
  }, [data])

  const hasNoOrganizationControls = organizationControlsData?.controls.totalCount === 0
  const hasNoReportControls = !sortedData || sortedData.length === 0 || sortedData.every((entry) => entry.controls.length === 0)

  const mappedControlIdsByControl = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const entry of sortedData ?? []) {
      for (const control of entry.controls) {
        const related = isCustomView ? getFrameworkRelatedControls(control.relatedControls) : getOrgRelatedControls(control.relatedControls)
        map.set(
          control.id,
          related.map((r) => r.id),
        )
      }
    }
    return map
  }, [sortedData, isCustomView])

  const clientReportFilters = useMemo(() => [...reportFilters].filter((filterId) => !QUERY_REPORT_FILTER_IDS.has(filterId)), [reportFilters])

  const filteredSortedData = useMemo(() => {
    if (!sortedData || clientReportFilters.length === 0) return sortedData

    return sortedData
      .map((entry) => ({
        ...entry,
        controls: entry.controls.filter((control) => {
          const evidenceTotal = control.evidenceStatus?.totalCount ?? 0
          const evidenceApproved = control.evidenceStatus?.approvedCount ?? 0
          const policyCount = control.linkedPolicies?.totalCount ?? 0
          const orgRelatedCount = getOrgRelatedControls(control.relatedControls).length
          const frameworkRelatedCount = getFrameworkRelatedControls(control.relatedControls).length

          for (const filterId of clientReportFilters) {
            if (filterId === 'NOT_APPROVED' && control.status === ControlControlStatus.APPROVED) return false
            if (filterId === 'NO_OWNER' && control.controlOwner) return false
            if (filterId === 'NO_EVIDENCE' && evidenceTotal !== 0) return false
            if (filterId === 'EVIDENCE_NON_APPROVED' && !(evidenceTotal > 0 && evidenceApproved < evidenceTotal)) return false
            if (filterId === 'NO_POLICIES' && policyCount !== 0) return false
            if (filterId === 'NO_ORG_CONTROLS' && !isCustomView && orgRelatedCount !== 0) return false
            if (filterId === 'NO_FRAMEWORK_CONTROLS' && isCustomView && frameworkRelatedCount !== 0) return false
          }
          return true
        }),
      }))
      .filter((entry) => entry.controls.length > 0)
  }, [sortedData, clientReportFilters, isCustomView])

  const { sections, controlsExpandedBySearch, appliedSearchTerm } = useReportSearch(filteredSortedData, searchTerm)

  const { expandedItems, expandedControls, allExpanded, setControlExpanded, toggleCategoryOpen, toggleAll, toggleCategorySubcontrols } = useReportExpansion({
    categories: sortedData,
    scope: where,
    sections,
    searchTerm: appliedSearchTerm,
    controlsExpandedBySearch,
  })

  const updateSelectedPrograms = useCallback(
    (programIds: string[]) => {
      setSelectedPrograms(programIds)
      setOrganizationStorageItem(REPORT_PROGRAMS_KEY, JSON.stringify(programIds), currentOrgId)
    },
    [currentOrgId],
  )

  useEffect(() => {
    setSelectedStandard(getOrganizationStorageItem(REPORT_STANDARD_KEY, currentOrgId) ?? '')
    setSelectedPrograms(readStoredPrograms(currentOrgId))
    setReportFilters(new Set())
    userSelectedStandardRef.current = false
  }, [currentOrgId])

  useEffect(() => {
    if (!isSuccessStandards || !selectedStandard || selectedStandard === 'CUSTOM') return
    if (standardOptions.some((option) => option.value === selectedStandard)) return
    // On an org switch this effect can fire with the previous org's standard still in
    // state (the reset effect's update lands next render); only clean up once state
    // reflects what is actually stored for the current org.
    if (getOrganizationStorageItem(REPORT_STANDARD_KEY, currentOrgId) !== selectedStandard) return

    setSelectedStandard('')
    // Remove rather than store '' so the auto-select effect can still pick a default
    removeOrganizationStorageItem(REPORT_STANDARD_KEY, currentOrgId)
  }, [isSuccessStandards, selectedStandard, standardOptions, currentOrgId])

  useEffect(() => {
    if (!isSuccessPrograms || selectedPrograms.length === 0) return
    const availableProgramIds = new Set(programOptions.map((option) => option.value))
    const validPrograms = selectedPrograms.filter((id) => availableProgramIds.has(id))
    if (validPrograms.length === selectedPrograms.length) return

    updateSelectedPrograms(validPrograms)
  }, [isSuccessPrograms, selectedPrograms, programOptions, updateSelectedPrograms])

  useEffect(() => {
    if (isSuccessStandards && standardOptions.length > 0 && getOrganizationStorageItem(REPORT_STANDARD_KEY, currentOrgId) === null) {
      const first = standardOptions[0].value
      setSelectedStandard(first)
      setOrganizationStorageItem(REPORT_STANDARD_KEY, first, currentOrgId)
    }
  }, [isSuccessStandards, standardOptions, currentOrgId])

  useEffect(() => {
    if (userSelectedStandardRef.current) return
    if (effectiveStandard !== 'CUSTOM') return
    if (hasNarrowingFilters) return
    if (isLoading || isLoadingMore || !data || !hasNoReportControls) return
    if (!isSuccessStandards || standardOptions.length === 0) return

    const preferred = standardOptions.find((opt) => opt.label.replace(/\s+/g, '').toLowerCase() === 'soc2') ?? standardOptions[0]
    setSelectedStandard(preferred.value)
  }, [effectiveStandard, hasNarrowingFilters, isLoading, isLoadingMore, data, hasNoReportControls, isSuccessStandards, standardOptions])

  const { groups } = useGetGroupNames({ enabled: isSelectionMode })

  const { selectedControlIds, selectedSubcontrolIds, toggleControlSelection, toggleSubcontrolSelection, batchSelectSubcontrols, setSelectionForCategory, clearSelection, handleBulkAction } =
    useReportSelection({ mappedControlIdsByControl })

  useEffect(() => {
    if (!isLoadingMore || !isSelectionMode) return
    clearSelection()
    setIsSelectionMode(false)
  }, [isLoadingMore, isSelectionMode, clearSelection])

  const toggleReportFilter = useCallback((filterId: ReportFilterId) => {
    setReportFilters((prev) => {
      const next = new Set(prev)
      if (next.has(filterId)) next.delete(filterId)
      else next.add(filterId)
      return next
    })
  }, [])

  const selectFilter = (value: string) => {
    if (!value || value === effectiveStandard) return
    userSelectedStandardRef.current = true
    setSelectedStandard(value)
    setOrganizationStorageItem(REPORT_STANDARD_KEY, value, currentOrgId)
  }

  const toggleProgram = (id: string) => updateSelectedPrograms(selectedPrograms.includes(id) ? selectedPrograms.filter((p) => p !== id) : [...selectedPrograms, id])

  const clearReportFilters = () => setReportFilters(new Set())

  const clearAllFilters = () => {
    clearReportFilters()
    if (selectedPrograms.length > 0) updateSelectedPrograms([])
  }

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Compliance', href: '/programs' },
      { label: 'Controls', href: '/controls' },
    ])
  }, [setCrumbs])

  if (isLoadingOrganizationControls || !organizationControlsData) {
    return <ControlReportPageSkeleton />
  }

  const isSearching = appliedSearchTerm !== ''
  const matchCount = sections.reduce((total, { controls }) => total + controls.length, 0)
  const hasNoMatchingControls = sections.length === 0
  const standardLabel = standardOptions.find((option) => option.value === effectiveStandard)?.label
  const controlsNoun = isCustomView ? 'organization controls' : standardLabel ? `${standardLabel} controls` : 'controls'
  const showList = !hasNoOrganizationControls && !hasNoMatchingControls

  return (
    <div style={hasNoOrganizationControls ? undefined : { minWidth: `${getGridMinWidth(isCustomView, isSelectionMode)}px` }}>
      <ReportToolbar
        active={active}
        setActive={setActive}
        allExpanded={allExpanded}
        onToggleExpandAll={toggleAll}
        isSelectionMode={isSelectionMode}
        onToggleSelectionMode={() => {
          if (isSelectionMode) clearSelection()
          setIsSelectionMode((prev) => !prev)
        }}
        effectiveStandard={effectiveStandard}
        standardOptions={standardOptions}
        onSelectFilter={selectFilter}
        programOptions={programOptions}
        selectedPrograms={selectedPrograms}
        onToggleProgram={toggleProgram}
        isCustomView={isCustomView}
        reportFilters={reportFilters}
        onToggleReportFilter={toggleReportFilter}
        onClearReportFilters={clearReportFilters}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        createAllowed={createAllowed}
        hasNoControls={hasNoOrganizationControls}
        hasVisibleControls={!hasNoMatchingControls}
        canSelect={!isLoadingMore}
      />

      {isSelectionMode && (selectedControlIds.size > 0 || selectedSubcontrolIds.size > 0) && (
        <ReportBulkActionBar
          selectedControlCount={selectedControlIds.size}
          selectedSubcontrolCount={selectedSubcontrolIds.size}
          isCustomView={isCustomView}
          groups={groups}
          programOptions={programOptions}
          onApply={handleBulkAction}
          onClear={clearSelection}
        />
      )}

      <p role="status" className="sr-only">
        {isSearching && showList && `${pluralizeWithCount(matchCount, 'control')} found`}
      </p>

      <div className="space-y-2">
        {hasNoOrganizationControls ? (
          <ReportEmptyState />
        ) : !data ? (
          <ControlReportPageSkeleton />
        ) : showList ? (
          <ReportVirtualList
            sections={sections}
            isSearching={isSearching}
            expandedItems={expandedItems}
            expandedControls={expandedControls}
            isCustomView={isCustomView}
            isSelectionMode={isSelectionMode}
            selectedControlIds={selectedControlIds}
            selectedSubcontrolIds={selectedSubcontrolIds}
            onToggleCategoryOpen={toggleCategoryOpen}
            onToggleControl={setControlExpanded}
            onToggleCategorySubcontrols={toggleCategorySubcontrols}
            onSelectControl={toggleControlSelection}
            onSelectAllControls={setSelectionForCategory}
            onSelectSubcontrol={toggleSubcontrolSelection}
            onSelectAllSubcontrols={batchSelectSubcontrols}
          />
        ) : isLoadingMore ? (
          <ControlReportPageSkeleton />
        ) : (
          <TableEmptyStateProvider
            noun="control"
            pluralNoun={controlsNoun}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            extraFilterCount={reportFilters.size + selectedPrograms.length}
            onClearExtraFilters={clearAllFilters}
          >
            <TableEmptyState fallback={`No ${controlsNoun} yet`} />
          </TableEmptyStateProvider>
        )}
        {(isLoadingMore || isRefetching) && showList && <ReportLoadingIndicator loadedCount={loadedCount} totalCount={totalCount} isRefetching={isRefetching} />}
      </div>
    </div>
  )
}

export default ControlReportPage
