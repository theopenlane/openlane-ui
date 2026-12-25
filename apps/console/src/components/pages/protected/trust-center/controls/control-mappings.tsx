import React from 'react'
import { Badge } from '@theopenlane/ui/badge'
import { ControlHoverCard } from '@/components/shared/control-tooltip/control-tooltip'
import ShowMore from '@/components/shared/show-more/show-more'
import { StandardsHexagon } from '@/components/shared/standards-color-mapper/standards-color-mapper'
import { type TMapping } from './trust-center-control-rows'

const MAX_VISIBLE_MAPPINGS = 8

const mappingLabel = ({ framework, refCode }: TMapping) => [framework, refCode].filter(Boolean).join(' ')

const MappingChip: React.FC<{ mapping: TMapping; canOpenControl: boolean }> = ({ mapping, canOpenControl }) => {
  const control = canOpenControl ? mapping.control : undefined
  const chip = (
    <Badge variant="document" className="gap-1" title={control ? undefined : mappingLabel(mapping)} tabIndex={control ? 0 : undefined}>
      <StandardsHexagon shortName={mapping.framework ?? ''} />
      {mapping.refCode}
    </Badge>
  )
  if (!control) return chip

  return (
    <ControlHoverCard id={control.id} isSubcontrol={control.isSubcontrol}>
      {chip}
    </ControlHoverCard>
  )
}

const ControlMappings: React.FC<{ mappings: TMapping[]; canOpenControls: boolean }> = ({ mappings, canOpenControls }) => {
  if (mappings.length === 0) return null

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
      <span>Maps to:</span>
      <ShowMore items={mappings} limit={MAX_VISIBLE_MAPPINGS} renderItem={(mapping) => <MappingChip key={mappingLabel(mapping)} mapping={mapping} canOpenControl={canOpenControls} />} />
    </div>
  )
}

export default ControlMappings
