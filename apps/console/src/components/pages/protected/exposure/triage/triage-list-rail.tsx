'use client'

import React from 'react'
import { Search } from 'lucide-react'
import { Input } from '@theopenlane/ui/input'
import { Button } from '@theopenlane/ui/button'
import { Label } from '@theopenlane/ui/label'
import { Switch } from '@theopenlane/ui/switch'
import { cn } from '@theopenlane/ui/lib/utils'
import { getSeverityStyle } from '@/utils/severity'
import PastDueBadge from '@/components/shared/past-due-badge/past-due-badge'
import { LoadingSpinner } from '@/components/shared/loading/loading-spinner'
import { type TriageFacet, type TriageRailRow, type TriageRailSection } from './triage-utils'

type Props = {
  sections: TriageRailSection[]
  counts: { all: number; pastDue: number; critical: number }
  search: string
  onSearchChange: (value: string) => void
  facet: TriageFacet
  onFacetChange: (facet: TriageFacet) => void
  groupByCve: boolean
  onGroupByCveChange: (grouped: boolean) => void
  notice?: string
  selectedId: string | null
  onSelect: (id: string) => void
  isLoading: boolean
  hasMore: boolean
  isLoadingMore: boolean
  onLoadMore: () => void
}

const RailRow: React.FC<{ row: TriageRailRow; isSelected: boolean; onSelect: (id: string) => void }> = ({ row, isSelected, onSelect }) => (
  <button
    type="button"
    onClick={() => onSelect(row.id)}
    className={`flex w-full items-center gap-3 border-l-2 px-3 py-2.5 text-left transition-colors ${isSelected ? 'border-primary bg-muted' : 'border-transparent hover:bg-muted/60'}`}
  >
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-sm font-semibold" style={getSeverityStyle(row.severityLabel)}>
      {typeof row.score === 'number' ? row.score.toFixed(1) : '—'}
    </span>
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-medium">{row.title}</span>
      <span className="block truncate text-xs text-muted-foreground">{row.subline}</span>
    </span>
    <PastDueBadge show={row.pastDue} />
  </button>
)

const Section: React.FC<{ title: string; count: number; children: React.ReactNode }> = ({ title, count, children }) => (
  <div>
    <div className="sticky top-0 z-10 bg-secondary px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      {title} · {count}
    </div>
    {children}
  </div>
)

const TriageListRail: React.FC<Props> = ({
  sections,
  counts,
  search,
  onSearchChange,
  facet,
  onFacetChange,
  groupByCve,
  onGroupByCveChange,
  notice,
  selectedId,
  onSelect,
  isLoading,
  hasMore,
  isLoadingMore,
  onLoadMore,
}) => {
  const totalShown = sections.reduce((total, section) => total + section.rows.length, 0)

  const chips: { key: TriageFacet; label: string }[] = [
    { key: 'all', label: `All ${counts.all}` },
    { key: 'pastdue', label: `Past due ${counts.pastDue}` },
    { key: 'critical', label: `Critical ${counts.critical}` },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col border-r bg-secondary">
      <div className="shrink-0 space-y-3 border-b p-3">
        <div className="relative">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => onSearchChange(e.target.value)} placeholder="Search vulnerabilities…" className="pl-8" />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter vulnerabilities">
          {chips.map((chip) => {
            const isActive = facet === chip.key
            return (
              <Button key={chip.key} type="button" variant="tag" aria-pressed={isActive} className={cn(isActive && 'is-active')} onClick={() => onFacetChange(chip.key)}>
                {chip.label}
              </Button>
            )
          })}
        </div>
        <div className="flex items-center gap-2">
          <Switch id="triage-group-by-cve" checked={groupByCve} onCheckedChange={onGroupByCveChange} />
          <Label htmlFor="triage-group-by-cve" className="text-sm">
            Group by CVE
          </Label>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading ? (
          <LoadingSpinner label="Loading vulnerabilities" className="h-full" />
        ) : (
          <>
            {notice && <p className="px-3 py-2 text-xs text-muted-foreground">{notice}</p>}
            {totalShown === 0 && <p className="p-4 text-sm text-muted-foreground">No vulnerabilities match.</p>}

            {sections.map(
              (section) =>
                section.rows.length > 0 && (
                  <Section key={section.key} title={section.title} count={section.rows.length}>
                    {section.rows.map((row) => (
                      <RailRow key={row.id} row={row} isSelected={row.id === selectedId} onSelect={onSelect} />
                    ))}
                  </Section>
                ),
            )}

            {hasMore && (
              <div className="p-3">
                <Button type="button" variant="outline" full loading={isLoadingMore} disabled={isLoadingMore} onClick={onLoadMore}>
                  {isLoadingMore ? 'Loading…' : 'Load more'}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default TriageListRail
