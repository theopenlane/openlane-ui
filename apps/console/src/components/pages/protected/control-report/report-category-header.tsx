'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ChevronDown, ChevronsUpDown } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { ControlControlStatus } from '@repo/codegen/src/schema'
import { type ControlReportItem } from '@/lib/graphql-hooks/control'
import { useDismissible } from '@/hooks/useDismissible'
import { useSuggestionsEnabled } from '@/hooks/useSuggestionsEnabled'
import { Callout } from '@/components/shared/callout/callout'
import { DismissButton } from '@/components/shared/docs-help/suggestion-card'
import { getOrgRelatedRefCodes, hasPolicyGap, isFrameworkControl } from './report-coverage'
import { type ReportSection } from './report-search'
import { ResolveGapsPanel, useSectionGapGroups, type TGapControl } from './resolve-gaps-panel'

type ReportCategoryHeaderProps = {
  section: ReportSection
  isSearching: boolean
  isOpen: boolean
  expandedControls: Record<string, boolean>
  accentColor: string
  onToggleOpen: () => void
  onToggleCategorySubcontrols: () => void
}

const toGapControl = (control: ControlReportItem): TGapControl => ({
  id: control.id,
  refCode: control.refCode,
  referenceFramework: control.referenceFramework ?? '',
  description: control.description,
  existingRefCodes: getOrgRelatedRefCodes(control.relatedControls),
})

const ReportCategoryHeader: React.FC<ReportCategoryHeaderProps> = ({ section, isSearching, isOpen, expandedControls, accentColor, onToggleOpen, onToggleCategorySubcontrols }) => {
  const { category, controls, controlsBeforeSearch } = section
  const [showResolveGaps, setShowResolveGaps] = useState(false)
  const suggestionsEnabled = useSuggestionsEnabled()
  // partially covered controls can still have unmapped template suggestions, so every
  // framework control is checked and the ref codes it already has are filtered out
  const orgGapControls = useMemo(() => controlsBeforeSearch.filter(isFrameworkControl).map(toGapControl), [controlsBeforeSearch])
  const policyGapControls = useMemo(() => controlsBeforeSearch.filter(hasPolicyGap).map(toGapControl), [controlsBeforeSearch])
  const hasCheapGap = orgGapControls.length + policyGapControls.length > 0

  const { dismissed: confirmedEmpty, dismiss: markEmpty, isResolved: isEmptyCheckResolved } = useDismissible(`resolve-gaps-empty:${category || 'General'}`)
  const shouldCheck = !isSearching && suggestionsEnabled && hasCheapGap && isEmptyCheckResolved && !confirmedEmpty

  const gaps = useSectionGapGroups(shouldCheck ? orgGapControls : undefined, shouldCheck ? policyGapControls : undefined)

  useEffect(() => {
    if (shouldCheck && !gaps.isLoading && !gaps.hasError && gaps.totalCount === 0) markEmpty()
  }, [shouldCheck, gaps.isLoading, gaps.hasError, gaps.totalCount, markEmpty])

  // a failed lookup cannot say what is or is not a gap: keep the panel out of the
  // way without dismissing anything, so it comes back on the next load
  useEffect(() => {
    if (gaps.hasError) setShowResolveGaps(false)
  }, [gaps.hasError])

  const { dismissed: bannerDismissed, dismiss: dismissBanner } = useDismissible(`resolve-gaps-banner-dismissed:${category || 'General'}`)
  const showButton = shouldCheck && !gaps.hasError && gaps.totalCount > 0 && !bannerDismissed

  const hasSubs = controls.some((c) => (c.subcontrols?.length ?? 0) > 0)
  const allSubsExpanded = controls.filter((c) => (c.subcontrols?.length ?? 0) > 0).every((c) => expandedControls[c.id])
  const approvedCount = controlsBeforeSearch.filter((c) => c.status === ControlControlStatus.APPROVED).length
  const approvalPct = controlsBeforeSearch.length > 0 ? (approvedCount / controlsBeforeSearch.length) * 100 : 0
  const barClass = approvalPct === 100 ? 'coverage-bar-complete' : approvalPct > 0 ? 'coverage-bar-partial' : 'coverage-bar-empty'

  return (
    <div className={`border border-border border-l-4 ${isOpen ? 'rounded-t-md border-b-0' : 'rounded-md'}`} style={{ borderLeftColor: accentColor }}>
      {gaps.workers}
      <div className="px-4 py-3 space-y-3">
        <div className="flex justify-between items-center">
          <button type="button" className="size-fit group flex items-center gap-2 min-w-0" onClick={onToggleOpen}>
            <ChevronDown size={22} className={`transition-transform shrink-0 ${isOpen ? '' : '-rotate-90'}`} />
            <span className="text-xl">{category || 'General'}</span>
          </button>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-sm text-muted-foreground whitespace-nowrap min-w-[88px] text-right">
                <span className="font-medium text-foreground">{approvedCount}</span>/{controlsBeforeSearch.length} approved
              </span>
              <div className="w-24 h-1.5 rounded-full bg-border overflow-hidden shrink-0">
                <div className={`h-full rounded-full transition-all ${barClass}`} style={{ width: `${approvalPct}%` }} />
              </div>
            </div>
            {hasSubs && isOpen && (
              <Button
                type="button"
                variant="outline"
                className="h-7 px-2.5 text-xs gap-1.5"
                onClick={(e) => {
                  e.stopPropagation()
                  onToggleCategorySubcontrols()
                }}
              >
                <ChevronsUpDown size={12} />
                {allSubsExpanded ? 'Collapse subcontrols' : 'Expand subcontrols'}
              </Button>
            )}
          </div>
        </div>
        {showButton && (
          <Callout
            variant="recommendation"
            compact
            action={
              <>
                <Button type="button" variant="link" className="gap-1 text-[var(--color-recommendation)]" icon={<ArrowRight size={14} />} onClick={() => setShowResolveGaps(true)}>
                  Review recommendations
                </Button>
                <DismissButton onClick={dismissBanner} label="Dismiss resolve gaps banner" tooltip="Dismiss" />
              </>
            }
          >
            <span className="font-medium">{gaps.totalCount} recommended mappings are ready for review</span>
          </Callout>
        )}
      </div>
      {(shouldCheck || (showResolveGaps && suggestionsEnabled)) && !gaps.hasError && <ResolveGapsPanel open={showResolveGaps} onOpenChange={setShowResolveGaps} category={category} gaps={gaps} />}
    </div>
  )
}

export default ReportCategoryHeader
