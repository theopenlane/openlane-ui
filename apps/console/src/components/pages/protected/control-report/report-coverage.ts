import { ControlControlStatus } from '@repo/codegen/src/schema'
import { getOrgCoverageSeverityRank } from '@/components/shared/enum-mapper/control-enum'
import { type ControlReportItem } from '@/lib/graphql-hooks/control'
import { excludeTrustCenterControls } from '@/constants/system-standards'
import { type OrgCoverageData } from './org-coverage-cell'

export type RelatedControlItem = NonNullable<ControlReportItem['relatedControls']>[number]

const INACTIVE_STATUSES = new Set<string>([ControlControlStatus.ARCHIVED, ControlControlStatus.NOT_APPLICABLE])

const isOrgRelated = (related: RelatedControlItem): boolean => !related.referenceFramework || related.referenceFramework === 'CUSTOM'

export const getOrgRelatedControls = (related?: RelatedControlItem[] | null): RelatedControlItem[] => (related ?? []).filter((r) => isOrgRelated(r))

export const getFrameworkRelatedControls = (related?: RelatedControlItem[] | null): RelatedControlItem[] => excludeTrustCenterControls(related).filter((r) => !isOrgRelated(r))

export const deriveOrgCoverage = (related?: RelatedControlItem[] | null): OrgCoverageData | null => {
  const orgRefs = getOrgRelatedControls(related)
  if (orgRefs.length === 0) return null

  const active = orgRefs.filter((r) => !INACTIVE_STATUSES.has(r.status ?? ''))
  const approvedCount = active.filter((r) => r.status === ControlControlStatus.APPROVED).length

  let worstStatus: ControlControlStatus | null = null
  for (const { status } of active) {
    if (status && (!worstStatus || getOrgCoverageSeverityRank(status) < getOrgCoverageSeverityRank(worstStatus))) {
      worstStatus = status
    }
  }

  return {
    approvedCount,
    activeCount: active.length,
    worstStatus,
    orgControlRefs: orgRefs.map((r) => ({ id: r.id, refCode: r.refCode, status: r.status })),
  }
}

// a framework control (never a custom one) with neither org coverage nor a
// linked policy; what the section's "Resolve gaps" panel offers to fix
export const isFrameworkControl = (control: ControlReportItem): boolean => !!control.referenceFramework && control.referenceFramework !== 'CUSTOM'

// ref codes of the org controls already mapped, so suggestions skip templates the org has
export const getOrgRelatedRefCodes = (related?: RelatedControlItem[] | null): string[] => getOrgRelatedControls(related).flatMap((r) => (r.refCode ? [r.refCode] : []))

export const hasOrgCoverageGap = (control: ControlReportItem): boolean => {
  if (!isFrameworkControl(control)) return false
  const coverage = deriveOrgCoverage(control.relatedControls)
  return !coverage || coverage.activeCount === 0
}

export const hasPolicyGap = (control: ControlReportItem): boolean => {
  if (!isFrameworkControl(control)) return false
  return (control.linkedPolicies?.internalPolicies?.length ?? 0) === 0
}
