import React from 'react'
import { Badge } from '@theopenlane/ui/badge'
import ShowMore from '@/components/shared/show-more/show-more'
import { StandardsHexagon } from '@/components/shared/standards-color-mapper/standards-color-mapper'
import { type TMapping } from './trust-center-control-rows'

const MAX_VISIBLE_MAPPINGS = 8

const mappingLabel = ({ framework, refCode }: TMapping) => [framework, refCode].filter(Boolean).join(' ')

const ControlMappings: React.FC<{ mappings: TMapping[] }> = ({ mappings }) => {
  if (mappings.length === 0) return null

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
      <span>Maps to:</span>
      <ShowMore
        items={mappings}
        limit={MAX_VISIBLE_MAPPINGS}
        renderItem={(mapping) => (
          <Badge key={mappingLabel(mapping)} variant="document" className="gap-1" title={mappingLabel(mapping)}>
            <StandardsHexagon shortName={mapping.framework ?? ''} />
            {mapping.refCode}
          </Badge>
        )}
      />
    </div>
  )
}

export default ControlMappings
