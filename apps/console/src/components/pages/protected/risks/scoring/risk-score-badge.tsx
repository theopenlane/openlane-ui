import React from 'react'
import { tv } from 'tailwind-variants'
import { type RiskRiskImpact } from '@repo/codegen/src/schema'
import { cn } from '@theopenlane/ui/lib/utils'
import { hasRiskScore, riskLevelColor, riskLevelMeta } from '@/lib/risk-scoring'
import { ScoreBadge, colorSurfaceStyle } from '@/components/shared/score-badge/score-badge'
import { formatScoreValue } from '@/utils/strings'

const tileStyles = tv({
  base: 'inline-flex shrink-0 items-center justify-center rounded-md border font-semibold tabular-nums',
  variants: {
    size: {
      sm: 'size-6 text-xs',
      md: 'size-9 text-sm',
      lg: 'size-14 text-2xl',
    },
  },
  defaultVariants: { size: 'md' },
})

export const riskLevelSurfaceStyle = (level: RiskRiskImpact, strength = 20): React.CSSProperties => colorSurfaceStyle(riskLevelColor(level), strength)

type TRiskScoreTileProps = {
  score?: number | null
  level?: RiskRiskImpact
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export const RiskScoreTile: React.FC<TRiskScoreTileProps> = ({ score, level, size, className }) => {
  if (!hasRiskScore(score)) {
    return (
      <span role="img" className={cn(tileStyles({ size }), 'border-dashed border-border text-muted-foreground', className)} aria-label="Not scored">
        <span aria-hidden>–</span>
      </span>
    )
  }

  return (
    <span className={cn(tileStyles({ size }), !level && 'border-border text-muted-foreground', className)} style={level ? riskLevelSurfaceStyle(level, 30) : undefined}>
      {formatScoreValue(score)}
    </span>
  )
}

type TRiskScoreBadgeProps = {
  score: number
  level?: RiskRiskImpact
  className?: string
}

export const RiskScoreBadge: React.FC<TRiskScoreBadgeProps> = ({ score, level, className }) => {
  const levelLabel = level ? riskLevelMeta(level).label : 'Outside the scoring scale'
  return <ScoreBadge score={score} color={level && riskLevelColor(level)} label={levelLabel} ariaLabel={`Risk score ${formatScoreValue(score)}, ${levelLabel}`} className={className} />
}

type TRiskScoreInlineProps = {
  score?: number | null
  level?: RiskRiskImpact
}

export const RiskScoreInline: React.FC<TRiskScoreInlineProps> = ({ score, level }) => {
  if (!hasRiskScore(score)) {
    return <span className="text-muted-foreground">–</span>
  }

  return (
    <span className="inline-flex items-center gap-2">
      {level && <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: riskLevelColor(level) }} aria-hidden />}
      <span className="tabular-nums">{formatScoreValue(score)}</span>
      {level && <span className="text-muted-foreground">{riskLevelMeta(level).label}</span>}
    </span>
  )
}
