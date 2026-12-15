'use client'

import React, { useId } from 'react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import { Card } from '@theopenlane/ui/cardpanel'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { type RiskRiskImpact, type RiskRiskLikelihood } from '@repo/codegen/src/schema'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { useRiskScoringMatrix } from '@/lib/graphql-hooks/risk'
import {
  RISK_CREATE_DEFAULTS,
  isRiskImpact,
  isRiskLikelihood,
  riskCellScore,
  riskImpactWeight,
  riskLikelihoodWeight,
  riskLevelForScore,
  riskLevelMeta,
  riskLikelihoodLabel,
  riskWeightLabel,
} from '@/lib/risk-scoring'
import { formatScoreValue } from '@/utils/strings'
import { type CreateRisksFormData } from '../view/hooks/use-form-schema'
import { RiskScoreGrid } from './risk-score-grid'
import { RiskScoreTile } from './risk-score-badge'
import { SuggestedResponse } from './risk-level-scale'
import { RiskScoringUnavailable } from './risk-scoring-unavailable'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'

type TRiskScorePickerProps = {
  form: UseFormReturn<CreateRisksFormData>
}

export const RiskScorePicker: React.FC<TRiskScorePickerProps> = ({ form }) => {
  const { scoring, isPending, error } = useRiskScoringMatrix()
  useQueryErrorNotification({ error, description: 'Failed to load risk scoring' })
  const [impact, likelihood] = useWatch({ control: form.control, name: ['impact', 'likelihood'] })
  const impactId = useId()
  const likelihoodId = useId()

  const setScore = (nextImpact: RiskRiskImpact | undefined, nextLikelihood: RiskRiskLikelihood | undefined) => {
    form.setValue('impact', nextImpact, { shouldDirty: true })
    form.setValue('likelihood', nextLikelihood, { shouldDirty: true })
  }

  if (!scoring && !isPending) {
    return <RiskScoringUnavailable />
  }

  if (!scoring) {
    return <Skeleton height={240} className="w-full rounded-lg" role="status" aria-label="Loading risk scoring" />
  }

  const isPartial = !impact || !likelihood
  const effectiveImpact = impact ?? RISK_CREATE_DEFAULTS.impact
  const effectiveLikelihood = likelihood ?? RISK_CREATE_DEFAULTS.likelihood
  const score = riskCellScore(scoring, effectiveImpact, effectiveLikelihood)
  const level = riskLevelForScore(score, scoring.bands)
  const factors = `${riskWeightLabel(`${riskLevelMeta(effectiveImpact).label} impact`, riskImpactWeight(scoring, effectiveImpact))} × ${riskWeightLabel(`${riskLikelihoodLabel(effectiveLikelihood).toLowerCase()} likelihood`, riskLikelihoodWeight(scoring, effectiveLikelihood))}`

  return (
    <Card className="space-y-4 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-medium">Risk scoring</h3>
        <span className="text-xs text-muted-foreground">Score = Impact × Likelihood</span>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
        <RiskScoreGrid scoring={scoring} impact={impact} likelihood={likelihood} onSelect={setScore} label="Risk scoring grid" />

        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2">
            <label htmlFor={impactId} className="text-sm">
              Impact
            </label>
            <Select value={impact ?? ''} onValueChange={(value) => setScore(isRiskImpact(value) ? value : undefined, likelihood)}>
              <SelectTrigger id={impactId} className="w-full">
                <SelectValue placeholder="Select impact" />
              </SelectTrigger>
              <SelectContent>
                {scoring.impacts.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {riskWeightLabel(riskLevelMeta(option.value).label, option.weight)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <label htmlFor={likelihoodId} className="text-sm">
              Likelihood
            </label>
            <Select value={likelihood ?? ''} onValueChange={(value) => setScore(impact, isRiskLikelihood(value) ? value : undefined)}>
              <SelectTrigger id={likelihoodId} className="w-full">
                <SelectValue placeholder="Select likelihood" />
              </SelectTrigger>
              <SelectContent>
                {scoring.likelihoods.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {riskWeightLabel(riskLikelihoodLabel(option.value), option.weight)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-border p-3" aria-live="polite">
            <RiskScoreTile score={isPartial ? undefined : score} level={level} />
            {!isPartial && score && level ? (
              <div className="min-w-0 text-sm">
                <p className="font-medium">
                  {riskLevelMeta(level).label} risk · {formatScoreValue(score)} of {formatScoreValue(scoring.maxScore)}
                </p>
                <p className="text-xs text-muted-foreground">{factors}</p>
              </div>
            ) : (
              <div className="min-w-0 text-sm">
                <p className="font-medium">Not scored yet</p>
                <p className="text-xs text-muted-foreground">Pick a cell, or set impact and likelihood.</p>
                {score && level && (
                  <p className="text-xs text-muted-foreground">
                    Saved as is: {riskLevelMeta(level).label} risk · {formatScoreValue(score)} ({factors})
                  </p>
                )}
              </div>
            )}
          </div>

          <SuggestedResponse level={level} label="Suggested decision" />
        </div>
      </div>
    </Card>
  )
}
