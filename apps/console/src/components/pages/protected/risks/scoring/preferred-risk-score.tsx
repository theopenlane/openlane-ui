'use client'

import React from 'react'
import { useRiskScoringMatrix } from '@/lib/graphql-hooks/risk'
import { effectiveRiskScore, hasRiskScore, preferredRiskScoreKind, riskLevelForScore, riskScoreValues, type TRiskScoreFields, type TRiskScoreKind } from '@/lib/risk-scoring'
import { RiskScoreBadge, RiskScoreInline } from './risk-score-badge'

type TRiskScoreFieldsProps = {
  risk: TRiskScoreFields
}

export const usePreferredRiskScore = (risk: TRiskScoreFields) => {
  const { scoring, isPending } = useRiskScoringMatrix()
  const kind = preferredRiskScoreKind(risk)
  const score = effectiveRiskScore(scoring, risk, kind)
  return { scoring, isPending, kind, ...riskScoreValues(risk, kind), score, level: riskLevelForScore(score, scoring?.bands) }
}

export const PreferredRiskScore: React.FC<TRiskScoreFieldsProps> = ({ risk }) => {
  const { score, level } = usePreferredRiskScore(risk)
  return <RiskScoreInline score={score} level={level} />
}

export const RiskScoreOfKind: React.FC<TRiskScoreFieldsProps & { kind: TRiskScoreKind }> = ({ risk, kind }) => {
  const { scoring } = useRiskScoringMatrix()
  const score = effectiveRiskScore(scoring, risk, kind)
  return <RiskScoreInline score={score} level={riskLevelForScore(score, scoring?.bands)} />
}

export const PreferredRiskScoreBadge: React.FC<TRiskScoreFieldsProps & { className?: string }> = ({ risk, className }) => {
  const { score, level } = usePreferredRiskScore(risk)
  if (!hasRiskScore(score)) return null
  return <RiskScoreBadge score={score} level={level} className={className} />
}
