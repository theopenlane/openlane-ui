'use client'

import React from 'react'
import { ArrowRight } from 'lucide-react'
import { Card } from '@theopenlane/ui/cardpanel'
import { Button } from '@theopenlane/ui/button'
import { type GetRiskByIdQuery } from '@repo/codegen/src/schema'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { effectiveRiskScore, hasRiskScore, riskImpactWeight, riskLevelForScore, riskLevelMeta, riskLikelihoodLabel, riskLikelihoodWeight, riskWeightLabel } from '@/lib/risk-scoring'
import { formatScoreValue } from '@/utils/strings'
import { useSmartRouter } from '@/hooks/useSmartRouter'
import { type RiskTabValue } from '../view/detail/tabs/risk-detail-tabs'
import { RiskScoreTile } from './risk-score-badge'
import { RiskLevelScale, SuggestedResponse } from './risk-level-scale'
import { usePreferredRiskScore } from './preferred-risk-score'
import { RiskScoringUnavailable } from './risk-scoring-unavailable'

const RISK_SCORING_TAB: RiskTabValue = 'risk-review'

type TRiskScoreCardProps = {
  risk: GetRiskByIdQuery['risk']
  children?: React.ReactNode
}

export const RiskScoreCard: React.FC<TRiskScoreCardProps> = ({ risk, children }) => {
  const { replace } = useSmartRouter()
  const { scoring, isPending, kind, score, impact, likelihood, level } = usePreferredRiskScore(risk)
  const isResidual = kind === 'residual'
  const inherentScore = effectiveRiskScore(scoring, risk, 'inherent')
  const inherentLevel = riskLevelForScore(inherentScore, scoring?.bands)

  const openScoringTab = () => replace({ tab: RISK_SCORING_TAB })

  const factors =
    scoring && impact && likelihood
      ? `Impact ${riskWeightLabel(riskLevelMeta(impact).label, riskImpactWeight(scoring, impact))} × Likelihood ${riskWeightLabel(riskLikelihoodLabel(likelihood), riskLikelihoodWeight(scoring, likelihood))}`
      : undefined

  return (
    <Card className="p-4 bg-card rounded-xl shadow-xs">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="text-lg font-medium">Risk score</h3>
        <Button type="button" variant="link" icon={<ArrowRight size={14} />} onClick={openScoringTab}>
          View scoring
        </Button>
      </div>

      {!scoring && isPending ? (
        <div className="space-y-3" role="status" aria-label="Loading risk score">
          <Skeleton height={56} className="w-full rounded-md" />
          <Skeleton height={32} className="w-full rounded-md" />
        </div>
      ) : !scoring ? (
        <>
          <RiskScoringUnavailable />
          {children}
        </>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <RiskScoreTile score={score} level={level} size="lg" />
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{isResidual ? 'Residual score' : 'Inherent score'}</p>
              <p className="font-semibold">{level ? `${riskLevelMeta(level).label} risk` : hasRiskScore(score) ? 'Outside the scoring scale' : 'Not scored yet'}</p>
              {factors && <p className="text-xs text-muted-foreground">{factors}</p>}
              {isResidual && hasRiskScore(inherentScore) && hasRiskScore(score) && inherentLevel && level && (
                <p className="text-xs text-muted-foreground">
                  Inherent {formatScoreValue(inherentScore)} ({riskLevelMeta(inherentLevel).label}) → Residual {formatScoreValue(score)} ({riskLevelMeta(level).label})
                </p>
              )}
            </div>
          </div>

          <RiskLevelScale bands={scoring.bands} level={level} />

          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <SuggestedResponse level={level} />
            {!isResidual && (
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">Residual score</span>
                <span className="italic text-muted-foreground">Not set</span>
              </div>
            )}
          </div>

          {children}
        </div>
      )}
    </Card>
  )
}
