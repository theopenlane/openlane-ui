import React, { useMemo } from 'react'
import { Button } from '@theopenlane/ui/button'
import { cn } from '@theopenlane/ui/lib/utils'
import { type RiskRiskImpact, type RiskRiskLikelihood } from '@repo/codegen/src/schema'
import { riskCellScore, riskLevelForScore, riskLevelMeta, riskLikelihoodLabel, type TRiskScoringModel } from '@/lib/risk-scoring'
import { formatScoreValue } from '@/utils/strings'
import { riskLevelSurfaceStyle } from './risk-score-badge'

type TRiskScoreGridProps = {
  scoring: TRiskScoringModel
  impact?: RiskRiskImpact | null
  likelihood?: RiskRiskLikelihood | null
  onSelect?: (impact: RiskRiskImpact, likelihood: RiskRiskLikelihood) => void
  disabled?: boolean
  label: string
}

export const RiskScoreGrid: React.FC<TRiskScoreGridProps> = ({ scoring, impact, likelihood, onSelect, disabled, label }) => {
  const impactRows = useMemo(() => [...scoring.impacts].sort((a, b) => b.weight - a.weight), [scoring.impacts])
  const columnCount = scoring.likelihoods.length

  return (
    <div role="group" aria-label={label} className="-m-1 min-w-0 overflow-x-auto p-1">
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `auto repeat(${columnCount}, minmax(3rem, 1fr))` }}>
        {impactRows.map((row) => (
          <React.Fragment key={row.value}>
            <span className="flex items-center justify-end pr-2 text-xs text-muted-foreground">{riskLevelMeta(row.value).label}</span>
            {scoring.likelihoods.map((column) => {
              const score = riskCellScore(scoring, row.value, column.value) ?? 0
              const level = riskLevelForScore(score, scoring.bands)
              const isSelected = impact === row.value && likelihood === column.value
              const cellStyle = level ? riskLevelSurfaceStyle(level, isSelected ? 45 : 12) : undefined
              const cellLabel = `Impact ${riskLevelMeta(row.value).label}, likelihood ${riskLikelihoodLabel(column.value)}: score ${formatScoreValue(score)}`
              const cellClassName = cn('h-10 w-full min-w-0 rounded-md border text-sm font-semibold tabular-nums', isSelected && 'ring-2 ring-offset-1 ring-offset-card ring-current')

              return onSelect ? (
                <Button
                  key={column.value}
                  type="button"
                  variant="transparent"
                  className={cn(cellClassName, 'p-0 hover:brightness-110 disabled:opacity-60')}
                  style={cellStyle}
                  aria-label={cellLabel}
                  aria-pressed={isSelected}
                  disabled={disabled}
                  onClick={() => onSelect(row.value, column.value)}
                >
                  {formatScoreValue(score)}
                </Button>
              ) : (
                <span key={column.value} role="img" className={cn(cellClassName, 'flex items-center justify-center')} style={cellStyle} aria-label={isSelected ? `${cellLabel} (selected)` : cellLabel}>
                  {formatScoreValue(score)}
                </span>
              )
            })}
          </React.Fragment>
        ))}
        <span className="flex items-center justify-end pr-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Impact ↑</span>
        {scoring.likelihoods.map((column) => (
          <span key={column.value} className="pt-1 text-center text-xs leading-tight text-muted-foreground">
            {riskLikelihoodLabel(column.value)}
          </span>
        ))}
      </div>
      <p className="mt-1 text-right text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Likelihood →</p>
    </div>
  )
}
