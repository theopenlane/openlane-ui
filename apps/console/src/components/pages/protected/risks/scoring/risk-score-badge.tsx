import React from 'react'
import { tv } from 'tailwind-variants'
import { type RiskRiskImpact } from '@repo/codegen/src/schema'
import { cn } from '@theopenlane/ui/lib/utils'
import { hasRiskScore, riskLevelColor, riskLevelMeta } from '@/lib/risk-scoring'
import { tintedSurfaceStyle } from '@/utils/color-contrast'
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

export const riskLevelSurfaceStyle = (level: RiskRiskImpact, strength = 20): React.CSSProperties => {
  const color = riskLevelColor(level)
  return { ...tintedSurfaceStyle(color, strength), borderColor: `color-mix(in srgb, ${color} 55%, transparent)` }
}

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
  return (
    <span
      role="img"
      className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-full border py-0.5 pl-0.5 text-xs font-medium', level ? 'pr-2.5' : 'pr-0.5 border-border text-muted-foreground', className)}
      style={level ? riskLevelSurfaceStyle(level, 12) : undefined}
      aria-label={`Risk score ${formatScoreValue(score)}, ${levelLabel}`}
    >
      <span className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 tabular-nums', !level && 'bg-muted')} style={level ? riskLevelSurfaceStyle(level, 35) : undefined}>
        {formatScoreValue(score)}
      </span>
      {level && levelLabel}
    </span>
  )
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
