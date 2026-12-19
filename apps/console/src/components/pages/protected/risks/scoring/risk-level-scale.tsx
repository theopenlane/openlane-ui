import React from 'react'
import { type RiskRiskImpact } from '@repo/codegen/src/schema'
import { cn } from '@theopenlane/ui/lib/utils'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { formatRiskBandRange, riskLevelMeta, type TRiskBand } from '@/lib/risk-scoring'
import { riskLevelSurfaceStyle } from './risk-score-badge'

type TRiskLevelScaleProps = {
  bands: TRiskBand[]
  level?: RiskRiskImpact
}

export const RiskLevelScale: React.FC<TRiskLevelScaleProps> = ({ bands, level }) => (
  <ol className="grid gap-1" style={{ gridTemplateColumns: `repeat(${bands.length}, minmax(0, 1fr))` }} aria-label="Risk levels">
    {bands.map((band) => {
      const isActive = band.level === level
      return (
        <li
          key={band.level}
          className={cn('flex min-w-0 flex-col items-center rounded-md border px-1 py-1 text-center text-xs', isActive && 'font-semibold')}
          style={riskLevelSurfaceStyle(band.level, isActive ? 40 : 10)}
          aria-current={isActive || undefined}
        >
          <span className="truncate font-medium">{riskLevelMeta(band.level).label}</span>
          <span className="tabular-nums">{formatRiskBandRange(band)}</span>
        </li>
      )
    })}
  </ol>
)

type TSuggestedResponseProps = {
  level?: RiskRiskImpact
  label?: string
}

export const SuggestedResponse: React.FC<TSuggestedResponseProps> = ({ level, label = 'Suggested response' }) => {
  const meta = level ? riskLevelMeta(level) : undefined

  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      {meta?.tooltip ? (
        <SystemTooltip
          icon={
            <button type="button" className="cursor-help text-muted-foreground underline decoration-dotted underline-offset-4">
              {label}
            </button>
          }
          content={meta.tooltip}
          portal
        />
      ) : (
        <span className="text-muted-foreground">{label}</span>
      )}
      {meta?.response ? <span className="font-medium">{meta.response}</span> : <EmptyValue />}
    </div>
  )
}
