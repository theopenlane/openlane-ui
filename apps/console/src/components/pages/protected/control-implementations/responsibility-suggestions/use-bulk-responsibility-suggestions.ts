'use client'

import { useMemo } from 'react'
import { type ResponsibilitySourceNode, useBulkControlImplementationResponsibilitySources } from '@/lib/graphql-hooks/control-implementation'
import { rankResponsibilitySuggestions, type TResponsibilityRole, type TResponsibilitySuggestion } from './rank-responsibility-suggestions'
import { useResponsibilityUserMatches } from './use-responsibility-suggestions'

const NO_SUGGESTIONS: TResponsibilitySuggestion[] = []

const NO_CONTROLS: ResponsibilitySourceNode[] = []

export const useBulkResponsibilitySuggestions = ({ controlImplementationIds, role }: { controlImplementationIds: string[]; role: TResponsibilityRole }) => {
  const { data: controls = NO_CONTROLS, isPending, isPlaceholderData } = useBulkControlImplementationResponsibilitySources(controlImplementationIds)
  const isSourcesReady = controlImplementationIds.length > 0 && !isPending && !isPlaceholderData
  const { users, isLoading: isLoadingUsers } = useResponsibilityUserMatches(controls, isSourcesReady)
  const isReady = isSourcesReady && !isLoadingUsers

  const suggestions = useMemo(() => (isReady ? rankResponsibilitySuggestions({ role, controls, totalControls: controls.length, users }) : NO_SUGGESTIONS), [isReady, role, controls, users])

  return { suggestions, isLoading: !isReady && controlImplementationIds.length > 0 }
}
