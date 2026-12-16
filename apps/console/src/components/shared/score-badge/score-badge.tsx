import React from 'react'
import { cn } from '@theopenlane/ui/lib/utils'
import { tintedSurfaceStyle } from '@/utils/color-contrast'
import { formatScoreValue } from '@/utils/strings'

export const colorSurfaceStyle = (color: string, strength = 20): React.CSSProperties => ({
  ...tintedSurfaceStyle(color, strength),
  borderColor: `color-mix(in srgb, ${color} 55%, transparent)`,
})

type TScoreBadgeProps = {
  score: number
  color?: string
  label?: string
  ariaLabel: string
  className?: string
}

export const ScoreBadge: React.FC<TScoreBadgeProps> = ({ score, color, label, ariaLabel, className }) => (
  <span
    role="img"
    className={cn(
      'inline-flex shrink-0 items-center gap-1.5 rounded-full border py-0.5 pl-0.5 text-xs font-medium',
      color && label ? 'pr-2.5' : 'pr-0.5',
      !color && 'border-border text-muted-foreground',
      className,
    )}
    style={color ? colorSurfaceStyle(color, 12) : undefined}
    aria-label={ariaLabel}
  >
    <span className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 tabular-nums', !color && 'bg-muted')} style={color ? colorSurfaceStyle(color, 35) : undefined}>
      {formatScoreValue(score)}
    </span>
    {color && label}
  </span>
)
