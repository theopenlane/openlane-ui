import { useMemo, useState } from 'react'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useHasObjectType } from '@/lib/subscription-plan/hooks/use-module-access'
import { partitionByParent, useMappedControlSuggestions } from '@/lib/query-hooks/use-suggest-controls'
import { useAccessReviewControlSuggestion } from './use-access-review-control-suggestion'
import { type TControlCandidate } from './access-review-control-ranking'

export const useControlLink = ({ suggest }: { suggest: boolean }) => {
  const [picked, setPicked] = useState<TControlCandidate | null>(null)
  const [isIncluded, setIsIncluded] = useState(true)
  const [excludedIds, setExcludedIds] = useState<string[]>([])
  const hasControls = useHasObjectType(ObjectTypes.CONTROL)
  const canSuggest = suggest && hasControls
  const { suggestion, isPending: isSuggestionPending, error: suggestionError } = useAccessReviewControlSuggestion(canSuggest)

  const control = picked ?? (canSuggest ? suggestion : undefined)
  const { suggestions, isPending: isMappedPending, error: mappedError } = useMappedControlSuggestions({ controlId: control?.id ?? '' })
  const mapped = useMemo(() => suggestions.filter(({ id, referenceFramework }) => !!referenceFramework && !excludedIds.includes(id)), [suggestions, excludedIds])

  const isMappedLoading = !!control && isMappedPending && !mappedError
  const { controlIds: mappedControlIds, subcontrolIds: mappedSubcontrolIds } = partitionByParent(mapped)
  const isLinking = !!control && isIncluded

  return {
    control,
    isEdited: !!picked || !isIncluded || excludedIds.length > 0,
    isIncluded,
    setIsIncluded,
    mapped,
    mappedError: control ? mappedError : null,
    hasSuggestionError: !!suggestionError,
    isMappedLoading,
    isLoading: (canSuggest && !picked && isSuggestionPending) || (isIncluded && isMappedLoading),
    exclude: (id: string) => setExcludedIds((current) => [...current, id]),
    pick: (next: TControlCandidate | null) => {
      setPicked(next)
      setIsIncluded(true)
      setExcludedIds([])
    },
    controlIDs: isLinking ? [control.id, ...mappedControlIds] : [],
    subcontrolIDs: isLinking ? mappedSubcontrolIds : [],
  }
}

export type TControlLink = ReturnType<typeof useControlLink>
