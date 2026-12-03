import { RiskRiskImpact, RiskRiskLikelihood, RiskRiskStatus, type UpdateRiskInput } from '@repo/codegen/src/schema'
import { type TRiskScoreWeight, type TRiskScoringMatrix } from '@repo/codegen/src/risk-scoring-matrix'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { formatScoreValue } from '@/utils/strings'
import { isOneOf } from '@/utils/type-guards'
import { getSeverityColor } from '@/utils/severity'

export type TRiskWeight<T extends string> = { value: T; weight: number }

export type TRiskBand = { level: RiskRiskImpact; minScore: number; maxScore: number }

export type TRiskScoringModel = {
  impacts: TRiskWeight<RiskRiskImpact>[]
  likelihoods: TRiskWeight<RiskRiskLikelihood>[]
  bands: TRiskBand[]
  maxScore: number
}

export type TRiskScoreKind = 'inherent' | 'residual'

export type TRiskScoreFields = {
  score?: number | null
  impact?: RiskRiskImpact | null
  likelihood?: RiskRiskLikelihood | null
  residualScore?: number | null
  residualImpact?: RiskRiskImpact | null
  residualLikelihood?: RiskRiskLikelihood | null
}

export type TRiskScoreValues = Pick<TRiskScoreFields, 'score' | 'impact' | 'likelihood'>

type TRiskBanner = { text: string; variant: 'danger' | 'warning' }

type TRiskLevelMeta = {
  label: string
  response: string
  tooltip: string
  color: string
  banner?: TRiskBanner
}

const RISK_LEVEL_META: Record<RiskRiskImpact, TRiskLevelMeta> = {
  [RiskRiskImpact.LOW]: {
    label: 'Low',
    response: 'Monitor or Accept',
    tooltip: 'Can usually be accepted and documented in the register, then checked at each review.',
    color: 'var(--color-success)',
  },
  [RiskRiskImpact.MODERATE]: {
    label: 'Medium',
    response: 'Planned Mitigation',
    tooltip: 'Schedule controls or an action plan as part of regular work.',
    color: getSeverityColor('medium'),
  },
  [RiskRiskImpact.HIGH]: {
    label: 'High',
    response: 'Priority Treatment',
    tooltip: 'Treat ahead of other work: add controls or an action plan, or transfer the risk.',
    color: getSeverityColor('high'),
    banner: { text: 'High risk – priority treatment required', variant: 'warning' },
  },
  [RiskRiskImpact.CRITICAL]: {
    label: 'Critical',
    response: 'Immediate Action',
    tooltip: 'Act now and assign an accountable owner.',
    color: getSeverityColor('critical'),
    banner: { text: 'Critical risk – immediate action required', variant: 'danger' },
  },
}

export const RISK_SCORE_FIELDS = {
  inherent: { score: 'score', impact: 'impact', likelihood: 'likelihood' },
  residual: { score: 'residualScore', impact: 'residualImpact', likelihood: 'residualLikelihood' },
} as const satisfies Record<TRiskScoreKind, Record<keyof TRiskScoreValues, keyof TRiskScoreFields>>

export const RISK_IMPACT_ORDER = [RiskRiskImpact.LOW, RiskRiskImpact.MODERATE, RiskRiskImpact.HIGH, RiskRiskImpact.CRITICAL] as const

export const RISK_LIKELIHOOD_ORDER = [RiskRiskLikelihood.RARE, RiskRiskLikelihood.UNLIKELY, RiskRiskLikelihood.LIKELY, RiskRiskLikelihood.HIGHLY_LIKELY, RiskRiskLikelihood.ALMOST_CERTAIN] as const

export const riskLevelMeta = (level: RiskRiskImpact): TRiskLevelMeta => RISK_LEVEL_META[level] ?? { label: getEnumLabel(level), response: '', tooltip: '', color: 'var(--color-muted-foreground)' }

export const riskLevelColor = (level: RiskRiskImpact) => riskLevelMeta(level).color

export const riskLikelihoodLabel = (likelihood: RiskRiskLikelihood) => getEnumLabel(likelihood)

export const isRiskImpact = isOneOf(Object.values(RiskRiskImpact))
export const isRiskLikelihood = isOneOf(Object.values(RiskRiskLikelihood))

const knownWeights = <T extends string>(weights: TRiskScoreWeight[], isKnown: (value: string) => value is T): TRiskWeight<T>[] =>
  weights.flatMap(({ value, weight }) => (isKnown(value) && weight > 0 ? [{ value, weight }] : []))

export const buildRiskScoringModel = (matrix: TRiskScoringMatrix): TRiskScoringModel => {
  const impacts = knownWeights(matrix.impacts, isRiskImpact)
  const likelihoods = knownWeights(matrix.likelihoods, isRiskLikelihood)
  const cellScores = impacts.flatMap((impact) => likelihoods.map((likelihood) => impact.weight * likelihood.weight))
  const lowestScoreAbove = (floor: number) => Math.min(...cellScores.filter((cellScore) => cellScore > floor))
  const sortedBands = matrix.bands.flatMap(({ impact, maxScore }) => (isRiskImpact(impact) ? [{ level: impact, maxScore }] : [])).sort((a, b) => a.maxScore - b.maxScore)

  const bands = sortedBands.map((band, index) => ({ ...band, minScore: lowestScoreAbove(index === 0 ? 0 : sortedBands[index - 1].maxScore) })).filter((band) => band.minScore <= band.maxScore)

  return { impacts, likelihoods, bands, maxScore: bands[bands.length - 1]?.maxScore ?? 0 }
}

export const hasRiskScore = (score: number | null | undefined): score is number => typeof score === 'number' && score > 0

export const riskLevelForScore = (score: number | null | undefined, bands: TRiskBand[] | undefined): RiskRiskImpact | undefined => {
  if (!hasRiskScore(score)) return undefined
  return bands?.find((band) => score <= band.maxScore)?.level
}

const weightOf = <T extends string>(weights: TRiskWeight<T>[], value: T | null | undefined) => weights.find((weight) => weight.value === value)?.weight

export const riskImpactWeight = (scoring: TRiskScoringModel, impact: RiskRiskImpact | null | undefined) => weightOf(scoring.impacts, impact)

export const riskLikelihoodWeight = (scoring: TRiskScoringModel, likelihood: RiskRiskLikelihood | null | undefined) => weightOf(scoring.likelihoods, likelihood)

export const riskCellScore = (scoring: TRiskScoringModel, impact: RiskRiskImpact | null | undefined, likelihood: RiskRiskLikelihood | null | undefined): number | undefined => {
  const impactWeight = riskImpactWeight(scoring, impact)
  const likelihoodWeight = riskLikelihoodWeight(scoring, likelihood)
  return impactWeight && likelihoodWeight ? impactWeight * likelihoodWeight : undefined
}

export const formatRiskBandRange = (band: TRiskBand) => `${formatScoreValue(band.minScore)}–${formatScoreValue(band.maxScore)}`

export const riskWeightLabel = (label: string, weight: number | undefined) => (weight ? `${label} (${formatScoreValue(weight)})` : label)

export const riskScoreValues = (risk: TRiskScoreFields, kind: TRiskScoreKind): TRiskScoreValues => {
  const fields = RISK_SCORE_FIELDS[kind]
  return { score: risk[fields.score], impact: risk[fields.impact], likelihood: risk[fields.likelihood] }
}

export const RISK_CREATE_DEFAULTS = { impact: RiskRiskImpact.LOW, likelihood: RiskRiskLikelihood.LIKELY } as const

export const effectiveRiskScore = (scoring: TRiskScoringModel | undefined, risk: TRiskScoreFields, kind: TRiskScoreKind, { preferFactors = false } = {}) => {
  const { score, impact, likelihood } = riskScoreValues(risk, kind)
  const factorScore = scoring ? riskCellScore(scoring, impact, likelihood) : undefined
  if (preferFactors) return factorScore ?? score
  return hasRiskScore(score) ? score : factorScore
}

export const riskScoreInput = (kind: TRiskScoreKind, impact: RiskRiskImpact, likelihood: RiskRiskLikelihood): UpdateRiskInput =>
  kind === 'residual' ? { residualImpact: impact, residualLikelihood: likelihood } : { impact, likelihood }

export const preferredRiskScoreKind = (risk: TRiskScoreFields): TRiskScoreKind => (hasRiskScore(risk.residualScore) ? 'residual' : 'inherent')

const BANNER_HIDDEN_STATUSES: ReadonlySet<RiskRiskStatus> = new Set([RiskRiskStatus.MITIGATED, RiskRiskStatus.ARCHIVED])

export const riskLevelBanner = (level: RiskRiskImpact | undefined, status: RiskRiskStatus | null | undefined): TRiskBanner | undefined => {
  if (!level || (status && BANNER_HIDDEN_STATUSES.has(status))) return undefined
  return riskLevelMeta(level).banner
}
