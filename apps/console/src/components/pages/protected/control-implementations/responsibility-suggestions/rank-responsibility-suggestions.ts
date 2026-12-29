import { type ControlControlStatus, type SubcontrolControlStatus } from '@repo/codegen/src/schema'
import { type ResponsibilityChoice, type ResponsibilitySelection, type TResponsibilitySuggestionOption } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'
import { type TOrgMemberWithGroups } from '@/lib/graphql-hooks/member'
import { getControlStatusMaturityRank } from '@/components/shared/enum-mapper/control-enum'
import { compareNatural } from '@/lib/sort'
import { formatTruncatedList, pluralize } from '@/utils/strings'

export type TResponsibilityRole = 'owner' | 'delegate'

const RESPONSIBILITY_ROLES = ['owner', 'delegate'] as const satisfies readonly TResponsibilityRole[]

type TSourceGroup = { id: string; displayName: string }

export type TResponsibilitySourceControl = {
  id: string
  refCode: string
  status?: ControlControlStatus | SubcontrolControlStatus | null
  updatedAt?: string | null
  controlOwner?: TSourceGroup | null
  delegate?: TSourceGroup | null
}

export type TResponsibilitySuggestion = TResponsibilitySuggestionOption & { summary: string }

const MAX_REASON_REF_CODES = 5

type TCandidate = {
  group: TSourceGroup
  controlIds: Set<string>
  refCodesByRole: Record<TResponsibilityRole, string[]>
  bestStatusRank: number
  latestUpdatedAt: number
}

const nameKey = (name: string) => name.trim().toLowerCase()

const collectCandidates = (controls: TResponsibilitySourceControl[]) => {
  const candidates = new Map<string, TCandidate>()

  controls.forEach((control) => {
    RESPONSIBILITY_ROLES.forEach((role) => {
      const group = role === 'owner' ? control.controlOwner : control.delegate
      if (!group?.id) return

      const candidate = candidates.get(group.id) ?? {
        group,
        controlIds: new Set<string>(),
        refCodesByRole: { owner: [], delegate: [] },
        bestStatusRank: Number.MAX_SAFE_INTEGER,
        latestUpdatedAt: 0,
      }
      candidate.controlIds.add(control.id)
      candidate.refCodesByRole[role].push(control.refCode)
      candidate.bestStatusRank = Math.min(candidate.bestStatusRank, getControlStatusMaturityRank(control.status))
      candidate.latestUpdatedAt = Math.max(candidate.latestUpdatedAt, Date.parse(control.updatedAt ?? '') || 0)
      candidates.set(group.id, candidate)
    })
  })

  return [...candidates.values()]
}

const compareCandidates =
  (role: TResponsibilityRole) =>
  (a: TCandidate, b: TCandidate): number =>
    b.refCodesByRole[role].length - a.refCodesByRole[role].length ||
    b.controlIds.size - a.controlIds.size ||
    a.bestStatusRank - b.bestStatusRank ||
    b.latestUpdatedAt - a.latestUpdatedAt ||
    a.group.displayName.localeCompare(b.group.displayName)

const findGroupUser = (group: TSourceGroup, users: TOrgMemberWithGroups[]) => {
  const matches = users.filter((user) => user.groupIds.includes(group.id) && nameKey(user.displayName) === nameKey(group.displayName))
  return matches.length === 1 ? matches[0] : undefined
}

const describeReason = (name: string, refCodesByRole: Record<TResponsibilityRole, string[]>) => {
  const parts = RESPONSIBILITY_ROLES.filter((role) => refCodesByRole[role].length > 0).map((role) => {
    const refCodes = [...refCodesByRole[role]].sort(compareNatural)
    return `${role} of ${formatTruncatedList(refCodes, refCodes.length, MAX_REASON_REF_CODES)}`
  })
  return `${name} is the ${parts.join('; and the ')}`
}

const toSuggestion = (candidate: TCandidate, selection: ResponsibilityChoice, totalControls: number): TResponsibilitySuggestion => {
  const count = candidate.controlIds.size
  const summary = `${count} of ${totalControls} ${pluralize(totalControls, 'control')}`
  return {
    selection,
    summary,
    hint: count === 1 ? (candidate.refCodesByRole.owner[0] ?? candidate.refCodesByRole.delegate[0] ?? summary) : summary,
    reason: describeReason(selection.displayName ?? candidate.group.displayName, candidate.refCodesByRole),
  }
}

const isSameSelection = (selection: ResponsibilityChoice, other: ResponsibilitySelection) => !!other && other.type === selection.type && other.value === selection.value

export const rankResponsibilitySuggestions = ({
  role,
  controls,
  totalControls,
  users,
  exclude,
}: {
  role: TResponsibilityRole
  controls: TResponsibilitySourceControl[]
  totalControls: number
  users: TOrgMemberWithGroups[]
  exclude?: ResponsibilitySelection
}): TResponsibilitySuggestion[] => {
  const seenUsers = new Set<string>()

  return collectCandidates(controls)
    .sort(compareCandidates(role))
    .flatMap((candidate) => {
      const user = findGroupUser(candidate.group, users)
      const userSuggestion = user && !seenUsers.has(user.id) ? toSuggestion(candidate, { type: 'user', value: user.id, displayName: user.displayName }, totalControls) : null
      if (user) seenUsers.add(user.id)
      const groupSuggestion = toSuggestion(candidate, { type: 'group', value: candidate.group.id, displayName: candidate.group.displayName }, totalControls)
      return [userSuggestion, groupSuggestion].filter((suggestion): suggestion is TResponsibilitySuggestion => !!suggestion && !isSameSelection(suggestion.selection, exclude))
    })
}
