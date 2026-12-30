'use client'

import React, { useCallback, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { Network, List } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { Checkbox } from '@theopenlane/ui/checkbox'
import { Label } from '@theopenlane/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import { CheckboxFilterMenu } from '@/components/shared/filter-components/checkbox-filter-menu'
import { useGetCustomTypeEnums } from '@/lib/graphql-hooks/custom-type-enum'
import { Callout } from '@/components/shared/callout/callout'
import EmptyTabState from '@/components/shared/crud-base/tabs/empty-tab-state'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { SkeletonRows } from '@/components/shared/skeleton/skeleton-rows'
import { getVulnerabilityTitle, type TVulnerabilityDetail } from '../../../vulnerability-display'
import { useVulnerabilityExposure } from './use-vulnerability-exposure'
import ExposureMapList from './exposure-map-list'
import ExposureBulkActions, { type TSelectedReport } from './exposure-bulk-actions'
import { ExposureSelectionContext } from './exposure-report-node'
import { groupExposureRows, limitRowsByReports } from './exposure-model'
import { ExposureReportCounts } from './exposure-report-counts'
import { type TExposureMapState } from './use-exposure-map-state'
import { ExposureAssetLinkContext, useExposureAssetLinks } from './use-exposure-asset-links'

const ExposureRowsSkeleton = () => (
  <div className="space-y-2">
    <SkeletonRows count={4} height={40} />
  </div>
)

const ExposureMapGraph = dynamic(() => import('./exposure-map-graph'), { ssr: false, loading: ExposureRowsSkeleton })

const MAP_REPORT_STEP = 10

type TExposureSubject = Pick<TVulnerabilityDetail, 'id' | 'cveID' | 'open' | 'displayName' | 'externalID' | 'displayID'>

type TExposureMapTabProps = {
  vulnerability: TExposureSubject
  canEdit: boolean
  state: TExposureMapState
  markCurrent?: boolean
}

const LEGEND = [
  { key: 'open', swatch: <span className="size-3 rounded-sm border border-destructive/60 bg-destructive/10" />, label: 'Open' },
  { key: 'closed', swatch: <span className="size-3 rounded-sm border bg-muted/40" />, label: 'Fixed or dismissed' },
  { key: 'open-path', swatch: <span className="w-5 border-t border-dashed border-muted-foreground" />, label: 'Open path' },
  { key: 'closed-path', swatch: <span className="w-5 border-t border-muted-foreground" />, label: 'Closed path' },
  { key: 'source-owner', swatch: <span className="size-3 rounded-sm border border-dashed border-muted-foreground" />, label: 'Source owner with no asset' },
]

const ExposureMapTab: React.FC<TExposureMapTabProps> = ({ vulnerability, canEdit, state, markCurrent = true }) => {
  const { openOnly, setOpenOnly, scopes, setScopes, view, setView } = state
  const { enumOptions: scopeOptions } = useGetCustomTypeEnums({ where: { field: 'scope' } })
  const removedScopeOptions = scopes.filter((scope) => !scopeOptions.some((option) => option.value === scope)).map((scope) => ({ value: scope, label: scope }))
  const scopeFilterOptions = [...scopeOptions, ...removedScopeOptions]
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set())
  const exposure = useVulnerabilityExposure({ vulnerabilityId: vulnerability.id, cveID: vulnerability.cveID, isOpen: vulnerability.open !== false, openOnly, scopes, markCurrent })

  const assetLinks = useExposureAssetLinks(exposure.rows, canEdit)
  const [mapReportLimit, setMapReportLimit] = useState(MAP_REPORT_STEP)
  const reportsById = useMemo(
    () =>
      new Map<string, TSelectedReport>(
        exposure.reports.map((report) => {
          const assets = getNodes({ edges: report.assets.edges })
          return [
            report.id,
            {
              id: report.id,
              isOpen: report.open !== false,
              externalOwnerID: report.externalOwnerID,
              hasAsset: assets.length > 0,
              hasAssetEnvironment: assets.some((asset) => !!asset.environmentName?.trim()),
            },
          ]
        }),
      ),
    [exposure.reports],
  )
  const selected = useMemo<TSelectedReport[]>(() => [...selectedIds].flatMap((id) => reportsById.get(id) ?? []), [selectedIds, reportsById])

  const mapRows = useMemo(() => limitRowsByReports(exposure.rows, mapReportLimit), [exposure.rows, mapReportLimit])
  const mapGroups = useMemo(() => groupExposureRows(mapRows), [mapRows])
  const mapReportIds = useMemo(() => new Set(mapRows.map((row) => row.report.id)), [mapRows])
  const hiddenSelectedCount = view === 'map' ? selected.filter((report) => !mapReportIds.has(report.id)).length : 0
  const canShowMoreOnMap = reportsById.size > mapReportIds.size || exposure.hasNextPage

  const resetResults = () => {
    setSelectedIds(new Set())
    setMapReportLimit(MAP_REPORT_STEP)
  }

  const showMoreOnMap = () => {
    if (reportsById.size < mapReportLimit + MAP_REPORT_STEP && exposure.hasNextPage) void exposure.fetchNextPage()
    setMapReportLimit((limit) => limit + MAP_REPORT_STEP)
  }

  const toggle = useCallback(
    (reportId: string, isSelected: boolean) =>
      setSelectedIds((current) => {
        const next = new Set(current)
        if (isSelected) next.add(reportId)
        else next.delete(reportId)
        return next
      }),
    [],
  )
  const selectionContext = useMemo(() => ({ selectedIds, canSelect: canEdit, onToggle: toggle }), [selectedIds, canEdit, toggle])

  const cveLabel = getVulnerabilityTitle(vulnerability)
  const allSelected = reportsById.size > 0 && selected.length === reportsById.size

  const mapFooter =
    canShowMoreOnMap || mapReportLimit > MAP_REPORT_STEP ? (
      <>
        <span className="text-xs text-muted-foreground">
          Showing {mapReportIds.size} of {exposure.listTotal} reports
        </span>
        {canShowMoreOnMap && (
          <Button type="button" variant="secondary" disabled={exposure.isFetchingNextPage} onClick={showMoreOnMap}>
            {exposure.isFetchingNextPage ? 'Loading…' : `Show ${MAP_REPORT_STEP} more`}
          </Button>
        )}
        {mapReportLimit > MAP_REPORT_STEP && (
          <Button type="button" variant="secondary" onClick={() => setMapReportLimit(MAP_REPORT_STEP)}>
            Show fewer
          </Button>
        )}
        <Button type="button" variant="secondary" onClick={() => setView('list')}>
          View list
        </Button>
      </>
    ) : undefined

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ExposureReportCounts exposure={exposure} />
        <div className="flex flex-wrap items-center gap-4">
          {scopeFilterOptions.length > 0 && (
            <CheckboxFilterMenu
              groups={[{ label: 'Scope', options: scopeFilterOptions }]}
              selected={scopes}
              onChange={(next) => {
                setScopes(next)
                resetResults()
              }}
            />
          )}
          <div className="flex items-center gap-2">
            <Checkbox
              id="exposure-open-only"
              checked={openOnly}
              onCheckedChange={(checked) => {
                setOpenOnly(checked === true)
                resetResults()
              }}
            />
            <Label htmlFor="exposure-open-only">Open only</Label>
          </div>
          <Tabs panelless value={view} onValueChange={(value) => setView(value === 'list' ? 'list' : 'map')} variant="solid">
            <TabsList className="w-fit">
              <TabsTrigger value="map" className="inline-flex items-center justify-center gap-1.5">
                <Network size={14} />
                Map
              </TabsTrigger>
              <TabsTrigger value="list" className="inline-flex items-center justify-center gap-1.5">
                <List size={14} />
                List
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {!exposure.hasCve && (
        <Callout variant="info">This vulnerability has no CVE ID, so other reports of the same issue cannot be grouped with it. Add a CVE ID to see where else you are affected.</Callout>
      )}

      {markCurrent && exposure.currentHiddenReason === 'closed' && <Callout variant="info">This record is closed, so it is hidden while Open only is selected.</Callout>}
      {markCurrent && exposure.currentHiddenReason === 'scope' && <Callout variant="info">This record is hidden because neither it nor its assets are in the selected scope.</Callout>}

      {exposure.isPending ? (
        <ExposureRowsSkeleton />
      ) : exposure.isError ? (
        <EmptyTabState description="Reports for this CVE could not be loaded." />
      ) : exposure.rows.length === 0 ? (
        <EmptyTabState description={`${openOnly ? 'No open reports' : 'No reports found'} for this CVE${exposure.isScoped ? ' in the selected scope' : ''}.`} />
      ) : (
        <ExposureAssetLinkContext value={assetLinks}>
          {view === 'map' ? (
            <ExposureSelectionContext value={selectionContext}>
              <ExposureMapGraph groups={mapGroups} slaDefinitions={exposure.slaDefinitions} footer={mapFooter} />
            </ExposureSelectionContext>
          ) : (
            <ExposureMapList
              groups={exposure.groups}
              slaDefinitions={exposure.slaDefinitions}
              selectedIds={selectedIds}
              allSelected={allSelected}
              onToggle={toggle}
              onToggleAll={(isSelected) => setSelectedIds(isSelected ? new Set(reportsById.keys()) : new Set())}
              canSelect={canEdit}
            />
          )}
        </ExposureAssetLinkContext>
      )}

      {canEdit && selected.length > 0 && (
        <div className="sticky bottom-4 z-10 pr-12">
          <ExposureBulkActions selected={selected} cveLabel={cveLabel} hiddenCount={hiddenSelectedCount} onSettled={(remainingIds) => setSelectedIds(new Set(remainingIds))} />
        </div>
      )}

      {view === 'list' && exposure.hasNextPage && (
        <div className="flex items-center justify-center gap-3">
          <span className="text-xs text-muted-foreground">
            Showing {exposure.loadedReports} of {exposure.listTotal} reports
          </span>
          <Button type="button" variant="secondary" disabled={exposure.isFetchingNextPage} onClick={() => exposure.fetchNextPage()}>
            {exposure.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </Button>
        </div>
      )}

      {view === 'map' && exposure.rows.length > 0 && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          {LEGEND.map((item) => (
            <span key={item.key} className="inline-flex items-center gap-1.5">
              {item.swatch}
              {item.label}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export default ExposureMapTab
