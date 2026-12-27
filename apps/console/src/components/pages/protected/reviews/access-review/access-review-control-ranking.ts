import { type ControlSuggestionCandidateFieldsFragment, type ControlWhereInput } from '@repo/codegen/src/schema'
import { OPENLANE_BASELINE_STANDARD } from '@/constants/system-standards'

export type TControlCandidate = ControlSuggestionCandidateFieldsFragment

const TITLE_PHRASES = ['user access review', 'access review', 'review of user access', 'review of access', 'access recertification', 'access rights']

const DESCRIPTION_PHRASES = ['user access review', 'access review', 'reviews access', 'review access', 'access rights are reviewed']

const SUGGESTION_WHERE: ControlWhereInput = {
  or: [...TITLE_PHRASES.map((phrase) => ({ titleContainsFold: phrase })), ...DESCRIPTION_PHRASES.map((phrase) => ({ descriptionContainsFold: phrase }))],
}

export const CUSTOM_SUGGESTION_WHERE: ControlWhereInput = { and: [SUGGESTION_WHERE, { referenceFrameworkIsNil: true }] }

export const FRAMEWORK_SUGGESTION_WHERE: ControlWhereInput = { and: [SUGGESTION_WHERE, { referenceFrameworkNotNil: true }] }

const phraseRank = (text: string | null | undefined, phrases: string[]) => {
  const normalized = text?.toLowerCase() ?? ''
  const index = phrases.findIndex((phrase) => normalized.includes(phrase))
  return index === -1 ? null : index
}

const ownershipRank = ({ referenceFramework }: TControlCandidate) => {
  if (!referenceFramework) return 0
  return referenceFramework === OPENLANE_BASELINE_STANDARD.shortName ? 1 : 2
}

const matchRank = ({ title, description }: TControlCandidate) => phraseRank(title, TITLE_PHRASES) ?? TITLE_PHRASES.length + (phraseRank(description, DESCRIPTION_PHRASES) ?? DESCRIPTION_PHRASES.length)

export const pickAccessReviewControl = (candidates: TControlCandidate[]): TControlCandidate | undefined =>
  [...candidates].sort((a, b) => ownershipRank(a) - ownershipRank(b) || matchRank(a) - matchRank(b))[0]
