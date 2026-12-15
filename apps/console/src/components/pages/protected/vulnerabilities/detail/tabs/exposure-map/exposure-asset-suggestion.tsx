'use client'

import React, { use } from 'react'
import { Button } from '@theopenlane/ui/button'
import { cn } from '@theopenlane/ui/lib/utils'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { TruncatedCell } from '@theopenlane/ui/truncated-cell'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { pluralizeWithCount } from '@/utils/strings'
import { exposureAssetLabel } from '../../../../exposure/detail/exposure-asset-label'
import { ExposureAssetLinkContext } from './use-exposure-asset-links'

const AMBIGUOUS_HINT = 'Several assets match this source. Select the report and use Set asset / environment to choose one.'

type TExposureAssetSuggestionProps = {
  owner: string
  reportIds: string[]
  fallback: React.ReactNode
  className?: string
}

export const ExposureAssetSuggestion: React.FC<TExposureAssetSuggestionProps> = ({ owner, reportIds, fallback, className }) => {
  const { suggestionFor, isLinking, link } = use(ExposureAssetLinkContext)
  const suggestion = suggestionFor(owner)
  if (!suggestion) return fallback

  if (suggestion.kind === 'ambiguous') {
    return (
      <span className={cn('nodrag nopan flex min-w-0 items-center gap-1 text-muted-foreground', className)}>
        <span className="shrink-0">Not linked ·</span>
        <SystemTooltip
          portal
          icon={<span className="truncate underline decoration-dotted underline-offset-2">{pluralizeWithCount(suggestion.count, 'possible asset')}</span>}
          content={AMBIGUOUS_HINT}
        />
        <span className="sr-only">{AMBIGUOUS_HINT}</span>
      </span>
    )
  }

  const { asset, sameName } = suggestion
  const label = exposureAssetLabel(asset)
  const actionLabel = sameName ? 'Link asset' : 'Link'

  return (
    <span className={cn('nodrag nopan flex min-w-0 items-center gap-1 text-muted-foreground', className)}>
      <TruncatedCell portal className="min-w-0">
        {sameName ? 'Not linked' : `Suggested: ${label}`}
      </TruncatedCell>
      <span className="shrink-0">·</span>
      <Button
        type="button"
        variant="link"
        className="shrink-0 text-[length:inherit] font-normal"
        disabled={isLinking}
        descriptiveTooltipText={`${actionLabel} ${label} (${getEnumLabel(asset.assetType)})`}
        onClick={() => void link(reportIds, asset)}
      >
        {actionLabel}
      </Button>
    </span>
  )
}
