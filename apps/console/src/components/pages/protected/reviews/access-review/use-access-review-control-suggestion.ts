import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { type ControlWhereInput, type GetControlSuggestionCandidatesQuery, type GetControlSuggestionCandidatesQueryVariables } from '@repo/codegen/src/schema'
import { GET_CONTROL_SUGGESTION_CANDIDATES } from '@repo/codegen/query/control'
import { MAX_CONNECTION_RESULTS } from '@/constants/pagination'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { CONTROL_ELIGIBILITY } from '@/lib/query-hooks/use-suggest-controls'
import { CUSTOM_SUGGESTION_WHERE, FRAMEWORK_SUGGESTION_WHERE, pickAccessReviewControl, type TControlCandidate } from './access-review-control-ranking'

const EMPTY_CONTROLS: TControlCandidate[] = []

const useControlCandidates = (match: ControlWhereInput | null, enabled: boolean) => {
  const { client } = useGraphQLClient()
  const where: ControlWhereInput = match ? { and: [CONTROL_ELIGIBILITY, match] } : CONTROL_ELIGIBILITY

  const queryResult = useQuery({
    queryKey: ['controls', 'accessReviewCandidates', where],
    queryFn: () => client.request<GetControlSuggestionCandidatesQuery, GetControlSuggestionCandidatesQueryVariables>(GET_CONTROL_SUGGESTION_CANDIDATES, { where, first: MAX_CONNECTION_RESULTS }),
    enabled,
    placeholderData: undefined,
  })
  const controls = useMemo(() => (queryResult.data ? getNodes(queryResult.data.controls) : EMPTY_CONTROLS), [queryResult.data])

  return { ...queryResult, controls }
}

export const useAccessReviewControlSuggestion = (enabled: boolean) => {
  const custom = useControlCandidates(CUSTOM_SUGGESTION_WHERE, enabled)
  const framework = useControlCandidates(FRAMEWORK_SUGGESTION_WHERE, enabled && custom.isSuccess && custom.controls.length === 0)
  const source = custom.controls.length > 0 || custom.isError ? custom : framework
  const suggestion = useMemo(() => pickAccessReviewControl(source.controls), [source.controls])
  return { suggestion, isPending: source.isPending, error: source.error }
}

export const useControlSearch = (term: string, enabled: boolean) => useControlCandidates(term ? { or: [{ refCodeContainsFold: term }, { titleContainsFold: term }] } : null, enabled)
