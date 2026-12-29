'use client'

import { useCallback, useMemo } from 'react'
import { type ResponsibilitySelection } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'
import { isString } from '@/utils/type-guards'
import { useOrganization } from '@/hooks/useOrganization'
import { type ResponsibilitySourceNode, useControlImplementationResponsibilitySources } from '@/lib/graphql-hooks/control-implementation'
import { useGetOrgMemberGroups } from '@/lib/graphql-hooks/member'
import { createOrgPersistedStore, parseStringRecord, useOrgPersistedState } from '@/lib/storage/org-persisted-store'
import { rankResponsibilitySuggestions, type TResponsibilityRole, type TResponsibilitySuggestion } from './rank-responsibility-suggestions'

const dismissedSuggestionsStore = createOrgPersistedStore<Record<string, string>>(
  'control-implementation-dismissed-responsibility-suggestions',
  (raw) => parseStringRecord(raw, isString),
  () => ({}),
)

const NO_SUGGESTIONS: TResponsibilitySuggestion[] = []

const NO_CONTROLS: ResponsibilitySourceNode[] = []

const dismissalKey = (controlImplementationId: string, role: TResponsibilityRole) => `${controlImplementationId}:${role}`

export const useResponsibilityUserMatches = (controls: ResponsibilitySourceNode[], enabled: boolean) => {
  const { groupIds, groupNames } = useMemo(() => {
    const groups = controls
      .flatMap(({ controlOwner, delegate }) => [controlOwner, delegate])
      .filter((group) => !!group)
      .filter(({ displayName }) => displayName.trim())
    return {
      groupIds: [...new Set(groups.map(({ id }) => id))].sort(),
      groupNames: [...new Set(groups.map(({ displayName }) => displayName))].sort(),
    }
  }, [controls])

  return useGetOrgMemberGroups({
    where: { hasUserWith: [{ or: groupNames.map((name) => ({ displayNameEqualFold: name })) }] },
    groupWhere: { idIn: groupIds, isManaged: true },
    enabled: enabled && groupIds.length > 0,
  })
}

type TUseResponsibilitySuggestionsArgs = {
  controlImplementationId: string
  enabled: boolean
  owner: ResponsibilitySelection
  delegate: ResponsibilitySelection
}

export const useResponsibilitySuggestions = ({ controlImplementationId, enabled, owner, delegate }: TUseResponsibilitySuggestionsArgs) => {
  const { currentOrgId } = useOrganization()
  const { data: controls = NO_CONTROLS, isPending } = useControlImplementationResponsibilitySources(controlImplementationId, { enabled })
  const totalControls = controls.length

  const { users, isLoading: isLoadingUsers } = useResponsibilityUserMatches(controls, enabled)

  const isReady = enabled && !isPending && !isLoadingUsers

  const owners = useMemo(
    () => (isReady ? rankResponsibilitySuggestions({ role: 'owner', controls, totalControls, users, exclude: delegate }) : NO_SUGGESTIONS),
    [isReady, controls, totalControls, users, delegate],
  )
  const delegates = useMemo(
    () => (isReady ? rankResponsibilitySuggestions({ role: 'delegate', controls, totalControls, users, exclude: owner }) : NO_SUGGESTIONS),
    [isReady, controls, totalControls, users, owner],
  )

  const { value: dismissed, setValue: setDismissed } = useOrgPersistedState(dismissedSuggestionsStore, currentOrgId)
  const signature = useMemo(
    () =>
      controls
        .map(({ id }) => id)
        .sort()
        .join(','),
    [controls],
  )

  const isDismissed = useCallback((role: TResponsibilityRole) => dismissed[dismissalKey(controlImplementationId, role)] === signature, [dismissed, controlImplementationId, signature])

  const dismiss = useCallback(
    (role: TResponsibilityRole) => setDismissed({ ...dismissed, [dismissalKey(controlImplementationId, role)]: signature }),
    [dismissed, setDismissed, controlImplementationId, signature],
  )

  return { owners, delegates, isDismissed, dismiss }
}
