import { type ControlControlStatus, type GetRiskByIdQuery, type SubcontrolControlStatus, type UpdateReviewInput, type UpdateRiskInput } from '@repo/codegen/src/schema'
import { type TLinkedControlRow } from '@/components/shared/linked-controls/linked-control-groups'
import { getHrefForObjectType } from '@/utils/getHrefForObjectType'
import { omit, orClear, passthrough, richTextOrClear, type TFieldMappers } from '@/hooks/useDirtyInput'
import { type ReviewDetailNode, type ReviewFollowUpNode } from '@/lib/graphql-hooks/review'
import { taskStatusRank } from '@/components/shared/enum-mapper/task-enum'
import { type RiskReviewFormData } from './use-risk-review-form-schema'

export type TRiskReviewRisk = GetRiskByIdQuery['risk']

export const RISK_FOLLOW_UP_TASK_KIND = 'Risk Follow-up'

export const buildRiskReviewTitle = (risk: TRiskReviewRisk, now = new Date()) => `${risk.displayID} Review - ${now.getFullYear()}`

export const buildRiskReviewDefaults = (risk: TRiskReviewRisk, review?: ReviewDetailNode): RiskReviewFormData => ({
  title: review ? review.title : buildRiskReviewTitle(risk),
  reviewClassificationName: review?.reviewClassificationName ?? undefined,
  reviewKindName: review?.reviewKindName ?? undefined,
  summary: review?.summary ?? '',
  details: review?.details ?? '',
  impact: risk.impact ?? undefined,
  likelihood: risk.likelihood ?? undefined,
  residualImpact: risk.residualImpact ?? undefined,
  residualLikelihood: risk.residualLikelihood ?? undefined,
  riskDecision: risk.riskDecision ?? undefined,
  status: risk.status ?? undefined,
})

export const RISK_REVIEW_UPDATE_FIELDS = {
  title: passthrough,
  reviewClassificationName: orClear('clearReviewClassificationName'),
  reviewKindName: orClear('clearReviewKindName'),
  summary: orClear('clearSummary'),
  details: richTextOrClear('clearDetails'),
  impact: omit,
  likelihood: omit,
  residualImpact: omit,
  residualLikelihood: omit,
  riskDecision: omit,
  status: omit,
} satisfies TFieldMappers<RiskReviewFormData, UpdateReviewInput>

export const RISK_FROM_REVIEW_UPDATE_FIELDS = {
  title: omit,
  reviewClassificationName: omit,
  reviewKindName: omit,
  summary: omit,
  details: omit,
  impact: orClear('clearImpact'),
  likelihood: orClear('clearLikelihood'),
  residualImpact: orClear('clearResidualImpact'),
  residualLikelihood: orClear('clearResidualLikelihood'),
  riskDecision: orClear('clearRiskDecision'),
  status: orClear('clearStatus'),
} satisfies TFieldMappers<RiskReviewFormData, UpdateRiskInput>

export const sortFollowUps = (tasks: ReviewFollowUpNode[]) => [...tasks].sort((a, b) => taskStatusRank(a.status) - taskStatusRank(b.status))

type TControlRowSource = { id: string; refCode: string; title?: string | null; status?: ControlControlStatus | SubcontrolControlStatus | null }

export const buildControlRows = (controls: TControlRowSource[], subcontrols: (TControlRowSource & { controlID: string })[]): TLinkedControlRow[] => [
  ...controls.map(({ id, refCode, title, status }) => ({ id, refCode, title, status, href: getHrefForObjectType('controls', { id }), isSubcontrol: false })),
  ...subcontrols.map(({ id, refCode, title, status, controlID }) => ({ id, refCode, title, status, href: getHrefForObjectType('subcontrols', { id, controlId: controlID }), isSubcontrol: true })),
]
