'use client'

import React, { useId, useMemo } from 'react'
import { Link2, List, Network } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { Label } from '@theopenlane/ui/label'
import { Switch } from '@theopenlane/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import EmptyTabState from '@/components/shared/crud-base/tabs/empty-tab-state'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { useOrganization } from '@/hooks/useOrganization'
import { useOrgPersistedState } from '@/lib/storage/org-persisted-store'
import { buildFrameworkGroups, getArchivedLinkedControlCount, getLinkedControlCounts, hasOtherImplementations, type TLinkedControlsSource } from './linked-control-groups'
import { LinkedControlsEmptyState } from './linked-controls-empty-state'
import { LinkedControlsList } from './linked-controls-list'
import { LinkedControlsMap } from './linked-controls-map'
import { isLinkedControlsView, linkedControlsViewStore } from './linked-controls-view-store'

type TArchivedControlsToggleProps = {
  count: number
  checked: boolean
  disabled: boolean
  onCheckedChange: (checked: boolean) => void
}

const ArchivedControlsToggle = ({ count, checked, disabled, onCheckedChange }: TArchivedControlsToggleProps) => {
  const id = useId()

  return (
    <div className="ml-auto flex items-center gap-2">
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
      <Label htmlFor={id} className="cursor-pointer text-sm font-normal">
        Show archived ({count})
      </Label>
    </div>
  )
}

type TLinkedControlsPanelProps = {
  source?: TLinkedControlsSource | null
  isPending: boolean
  isRefreshing: boolean
  title?: string
  showArchived: boolean
  onShowArchivedChange: (showArchived: boolean) => void
  emptyDescription: string
  onLinkControls?: () => void
  emptyActions?: React.ReactNode
}

export const LinkedControlsPanel = ({ source, isPending, isRefreshing, title, showArchived, onShowArchivedChange, emptyDescription, onLinkControls, emptyActions }: TLinkedControlsPanelProps) => {
  const { currentOrgId } = useOrganization()
  const { value: view, setValue: setView } = useOrgPersistedState(linkedControlsViewStore, currentOrgId)
  const summary = useMemo(() => {
    if (!source) return null
    const groups = buildFrameworkGroups(source)
    return { groups, showOthers: hasOtherImplementations(groups), archivedCount: getArchivedLinkedControlCount(source), ...getLinkedControlCounts(source) }
  }, [source])

  if (isPending) {
    return <Skeleton height={160} className="w-full rounded-lg" />
  }

  if (!summary) {
    return <EmptyTabState title="Controls unavailable" description="The linked controls could not be loaded. Please try again later." />
  }

  const { groups, showOthers, archivedCount, loaded, total } = summary
  const heading = title && <h2 className="text-lg font-semibold">{title}</h2>
  const archivedToggle = (archivedCount > 0 || showArchived) && <ArchivedControlsToggle count={archivedCount} checked={showArchived} disabled={isRefreshing} onCheckedChange={onShowArchivedChange} />

  if (groups.length === 0) {
    const onlyArchived = archivedCount > 0 && !showArchived

    return (
      <section className="space-y-4">
        {(heading || archivedToggle) && (
          <div className="flex flex-wrap items-center gap-4">
            {heading}
            {archivedToggle}
          </div>
        )}
        <LinkedControlsEmptyState
          title={onlyArchived ? 'No active controls linked' : 'No controls linked yet'}
          description={onlyArchived ? 'Every linked control is archived. Turn on Show archived to see them.' : emptyDescription}
        >
          {onLinkControls && (
            <Button type="button" icon={<Link2 size={16} />} iconPosition="left" onClick={onLinkControls}>
              Link Controls
            </Button>
          )}
          {emptyActions}
        </LinkedControlsEmptyState>
      </section>
    )
  }

  return (
    <Tabs
      variant="solid"
      value={view}
      onValueChange={(next) => {
        if (isLinkedControlsView(next)) setView(next)
      }}
    >
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          {heading}
          <TabsList className="w-fit">
            <TabsTrigger value="map">
              <span className="inline-flex items-center gap-1.5">
                <Network size={14} />
                Map
              </span>
            </TabsTrigger>
            <TabsTrigger value="list">
              <span className="inline-flex items-center gap-1.5">
                <List size={14} />
                List
              </span>
            </TabsTrigger>
          </TabsList>
          {archivedToggle}
          {onLinkControls && (
            <Button type="button" variant="secondary" className={archivedToggle ? undefined : 'ml-auto'} icon={<Link2 size={16} />} iconPosition="left" onClick={onLinkControls}>
              Link Controls
            </Button>
          )}
        </div>
        <TabsContent value="map">
          <LinkedControlsMap groups={groups} showOthers={showOthers} />
        </TabsContent>
        <TabsContent value="list">
          <LinkedControlsList groups={groups} showOthers={showOthers} />
        </TabsContent>
        {loaded < total && (
          <p className="text-sm text-muted-foreground">
            Showing {loaded} of {total} linked controls.
          </p>
        )}
      </section>
    </Tabs>
  )
}
