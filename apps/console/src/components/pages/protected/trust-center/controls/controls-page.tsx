'use client'

import React, { use, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useNavigationGuard } from 'nextjs-nav-guard'
import { Button } from '@theopenlane/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import { Plus, SquarePlay } from 'lucide-react'
import CancelDialog from '@/components/shared/cancel-dialog/cancel-dialog'
import CountPill from '@/components/shared/count-badge/count-pill'
import ScrollableTabsList from '@/components/shared/detail-tabs/scrollable-tabs-list'
import { Loading } from '@/components/shared/loading/loading'
import { useExclusiveAction } from '@/hooks/useExclusiveAction'
import { useSmartRouter } from '@/hooks/useSmartRouter'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { canEdit, hasPermission } from '@/lib/authz/utils'
import { useGetTrustCenter } from '@/lib/graphql-hooks/trust-center'
import { useAccountRoles, useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import CatalogSetup from './catalog-setup'
import ControlDomainSections from './control-domain-sections'
import ControlsEmptyState from './controls-empty-state'
import ControlsToolbar from './controls-toolbar'
import CreateControlDialog from './create-control-dialog'
import DeleteControlDialog from './delete-control-dialog'
import EditControlDialog from './edit-control-dialog'
import LinkControlDialog from './link-control-dialog'
import PublishControlsDialog from './publish-controls-dialog'
import { type TControlCardActions, type TDeletableRow } from './trust-center-control-card'
import { groupRowsByCategory, matchesSearch, type TTrustCenterControlRow } from './trust-center-control-rows'
import { filterRows, getFilterOptions, TAB, TAB_LABELS, type TControlsFilter, type TControlsTab } from './trust-center-control-tabs'
import { useControlDrafts } from './use-control-drafts'
import { usePublishControlDrafts } from './use-publish-control-drafts'
import { useTrustCenterControlData } from './use-trust-center-control-data'

type TOpenDialog = { kind: 'publish' } | { kind: 'create' } | { kind: 'edit' | 'link'; row: TTrustCenterControlRow } | { kind: 'delete'; row: TDeletableRow }

const ControlsPage: React.FC = () => {
  const { setCrumbs } = use(BreadcrumbContext)
  const { data: session } = useSession()
  const { replace } = useSmartRouter()
  const tabParam = useSearchParams().get('tab')

  const { data: trustCenterData } = useGetTrustCenter()
  const { data: trustCenterPermission } = useAccountRoles(ObjectTypes.TRUST_CENTER, trustCenterData?.trustCenters?.edges?.[0]?.node?.id ?? '')
  const { data: orgPermission } = useOrganizationRoles()
  const canEditTrustCenter = canEdit(trustCenterPermission?.roles, session)
  const canMapControls = canEditTrustCenter && hasPermission(orgPermission?.roles, AccessEnum.CanCreateMappedControl, session)
  const canCreateControl = canMapControls && hasPermission(orgPermission?.roles, AccessEnum.CanCreateControl, session)

  const { catalogRows, customRows, linkedSourceIds, categories, hasCompliance, areLinksReady, isLoading, isError } = useTrustCenterControlData()
  const { hasDraft, isAdded, toggle, setAdded, discard } = useControlDrafts()
  const { publish } = usePublishControlDrafts()
  const { pending, runExclusive } = useExclusiveAction<'publish'>()

  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [filter, setFilter] = useState<TControlsFilter>('all')
  const [openSectionsByTab, setOpenSectionsByTab] = useState<Partial<Record<TControlsTab, string[]>>>({})
  const [dialog, setDialog] = useState<TOpenDialog | null>(null)

  const rowsByTab = useMemo<Record<TControlsTab, TTrustCenterControlRow[]>>(
    () => ({
      [TAB.PUBLISHED]: [...catalogRows, ...customRows].filter((row) => row.isPublished),
      [TAB.CATALOG]: catalogRows,
      [TAB.YOURS]: customRows,
    }),
    [catalogRows, customRows],
  )

  const hasOwnControls = hasCompliance && customRows.length > 0
  const tabs: TControlsTab[] = hasOwnControls ? [TAB.PUBLISHED, TAB.CATALOG, TAB.YOURS] : [TAB.PUBLISHED, TAB.CATALOG]
  const activeTab = tabs.find((tab) => tab === tabParam) ?? TAB.PUBLISHED
  const tabRows = rowsByTab[activeTab]

  const filterOptions = getFilterOptions(activeTab, tabRows, isAdded)
  const activeFilter = filterOptions.some(({ value }) => value === filter) ? filter : 'all'
  const groups = groupRowsByCategory(filterRows(tabRows, activeFilter, isAdded).filter((row) => matchesSearch(row, deferredSearch)))
  const groupNames = groups.map(({ category }) => category)
  const openSections = openSectionsByTab[activeTab] ?? (activeTab === TAB.CATALOG ? groupNames.slice(0, 1) : groupNames)
  const areAllOpen = groupNames.every((name) => openSections.includes(name))
  const setOpenSections = (sections: string[]) => setOpenSectionsByTab((previous) => ({ ...previous, [activeTab]: sections }))

  const draftRows = useMemo(() => [...catalogRows, ...customRows].filter(hasDraft), [catalogRows, customRows, hasDraft])
  const recommendedRows = catalogRows.filter((row) => row.isRecommended && !row.isPublished)
  const isDirty = draftRows.length > 0

  const navGuard = useNavigationGuard({
    enabled: ({ to, type }) => isDirty && !((type === 'push' || type === 'replace') && new URL(to, window.location.href).pathname === window.location.pathname),
  })

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Trust Center', href: '/trust-center/overview' },
      { label: 'Controls', href: '/trust-center/controls' },
    ])
  }, [setCrumbs])

  const goToTab = (tab: string, nextFilter: TControlsFilter = 'all') => {
    setFilter(nextFilter)
    replace({ tab: tab === TAB.PUBLISHED ? null : tab })
  }

  const closeDialog = () => setDialog(null)

  const handlePublish = async () => {
    const failedKeys = await publish(draftRows)
    discard(draftRows.filter((row) => !failedKeys.includes(row.key)))
    if (failedKeys.length === 0) closeDialog()
  }

  const handleAddRecommended = () => {
    setAdded(recommendedRows, true)
    goToTab(TAB.CATALOG, 'recommended')
  }

  const actions: TControlCardActions = {
    hasDraft,
    isAdded,
    onToggle: toggle,
    onEdit: (row) => setDialog({ kind: 'edit', row }),
    onLink: (row) => setDialog({ kind: 'link', row }),
    onDelete: (row) => setDialog({ kind: 'delete', row }),
    canEditTrustCenter,
    canCreateControl,
    canLinkControl: canMapControls && areLinksReady,
    canDeleteControl: canCreateControl,
    canOpenMappedControls: hasCompliance,
  }

  if (isLoading) return <Loading />
  if (isError) return <ControlsEmptyState title="Could not load controls" description="Refresh the page to try again." />

  const showCreate = canCreateControl && areLinksReady && (activeTab === TAB.YOURS || !hasOwnControls)

  return (
    <div className="p-4">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">Controls</h2>
        <div className="flex flex-wrap items-center gap-3">
          {showCreate && (
            <Button icon={<Plus />} iconPosition="left" variant="secondary" onClick={() => setDialog({ kind: 'create' })}>
              Create control
            </Button>
          )}
          {canEditTrustCenter && (
            <Button icon={<SquarePlay />} iconPosition="left" variant="primary" disabled={!isDirty} onClick={() => setDialog({ kind: 'publish' })}>
              Publish
            </Button>
          )}
        </div>
      </div>

      <Tabs panelless variant="underline" value={activeTab} onValueChange={goToTab} className="mb-4">
        <ScrollableTabsList>
          <TabsList className="w-max gap-2">
            {tabs.map((tab) => (
              <TabsTrigger key={tab} value={tab}>
                <span className="inline-flex items-center gap-1.5">
                  {TAB_LABELS[tab]}
                  <CountPill count={rowsByTab[tab].length} />
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </ScrollableTabsList>
      </Tabs>

      {tabRows.length > 0 ? (
        <>
          <ControlsToolbar
            search={search}
            onSearchChange={setSearch}
            filter={activeFilter}
            filterOptions={filterOptions}
            onFilterChange={setFilter}
            areAllOpen={areAllOpen}
            onToggleAllSections={() => setOpenSections(areAllOpen ? [] : groupNames)}
          />
          <ControlDomainSections groups={groups} openSections={openSections} onOpenSectionsChange={setOpenSections} actions={actions} onSetAdded={activeTab === TAB.PUBLISHED ? undefined : setAdded} />
          {groups.length === 0 && <p className="py-12 text-center text-muted-foreground">No controls found.</p>}
        </>
      ) : activeTab === TAB.CATALOG ? (
        <CatalogSetup canEditTrustCenter={canEditTrustCenter} />
      ) : (
        <ControlsEmptyState title="No controls published yet" description={`Controls you add from the Catalog${hasOwnControls ? ' or Your controls' : ''} appear here and on your trust center.`}>
          {canEditTrustCenter && recommendedRows.length > 0 && <Button onClick={handleAddRecommended}>Add recommended ({recommendedRows.length})</Button>}
          <Button variant="secondary" onClick={() => goToTab(TAB.CATALOG)}>
            Browse catalog
          </Button>
        </ControlsEmptyState>
      )}

      {dialog?.kind === 'publish' && <PublishControlsDialog rows={draftRows} isPublishing={!!pending} onClose={closeDialog} onPublish={() => runExclusive('publish', handlePublish)} />}
      {dialog?.kind === 'create' && <CreateControlDialog categories={categories} linkedSourceIds={linkedSourceIds} onClose={closeDialog} onCreated={() => goToTab(TAB.YOURS)} />}
      {dialog?.kind === 'edit' && <EditControlDialog key={dialog.row.key} row={dialog.row} categories={categories} onClose={closeDialog} />}
      {dialog?.kind === 'delete' && <DeleteControlDialog key={dialog.row.key} row={dialog.row} onClose={closeDialog} onDeleted={() => discard([dialog.row])} />}
      {dialog?.kind === 'link' && <LinkControlDialog key={dialog.row.key} row={dialog.row} linkedSourceIds={linkedSourceIds} onClose={closeDialog} />}

      <CancelDialog isOpen={navGuard.active} onConfirm={navGuard.accept} onCancel={navGuard.reject} />
    </div>
  )
}

export default ControlsPage
