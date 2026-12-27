'use client'

import React from 'react'
import { CalendarClock, Fingerprint, Layers, Plug, ScanLine } from 'lucide-react'
import CopyableText from '@/components/shared/copyable-text/copyable-text'
import { SelectField } from '@/components/shared/crud-base/form-fields/select-field'
import { TextField } from '@/components/shared/crud-base/form-fields/text-field'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { Link } from '@/components/shared/link/link'
import { PropertyCard } from '@/components/shared/property-row/property-card'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import { type AssetRelationships } from '@/lib/graphql-hooks/asset-detail'
import { integrationDefinitionHref } from '@/lib/integrations/run-health'
import { useSourceIntegrationProvider } from '@/lib/query-hooks/integrations'
import { formatDateTime } from '@/utils/date'
import { type EnumOptions } from '../table/types'
import { assetRowFieldProps, type TAssetSectionProps } from './asset-field-props'
import { getHrefForObjectType } from '@/utils/getHrefForObjectType'

const iconClass = 'h-4 w-4'

type TAssetSourceCardProps = TAssetSectionProps & {
  enumOpts: EnumOptions
  relationships: AssetRelationships | undefined
}

const AssetSourceCard: React.FC<TAssetSourceCardProps> = ({ enumOpts, relationships, ...sectionProps }) => {
  const { asset, isEditing, canEdit, internalEditing } = sectionProps
  const provider = useSourceIntegrationProvider(asset.sourceDefinitionID)
  const fieldProps = assetRowFieldProps(sectionProps)
  const sourcePlatform = relationships?.sourcePlatform
  const sourceIdentifier = asset.sourceIdentifier?.trim()
  const isEditingIdentifier = isEditing || internalEditing === 'sourceIdentifier'

  return (
    <PropertyCard title="Source">
      <SelectField
        name="sourceType"
        label="Source type"
        icon={<ScanLine className={iconClass} />}
        options={enumOpts.assetSourceTypeOptions}
        useCustomDisplay={false}
        renderValue={(value) => getEnumLabel(value)}
        {...fieldProps}
      />
      {sourcePlatform && (
        <PropertyRow icon={<Layers className={iconClass} />} label="Source platform">
          <Link href={getHrefForObjectType('platforms', { id: sourcePlatform.id })} prefetch={false}>
            {sourcePlatform.name}
          </Link>
        </PropertyRow>
      )}
      {provider && (
        <PropertyRow icon={<Plug className={iconClass} />} label="Integration">
          <Link href={integrationDefinitionHref(provider.id)} prefetch={false}>
            {provider.displayName}
          </Link>
        </PropertyRow>
      )}
      {asset.observedAt && (
        <PropertyRow icon={<CalendarClock className={iconClass} />} label="Last observed">
          {formatDateTime(asset.observedAt)}
        </PropertyRow>
      )}
      {(isEditingIdentifier || !sourceIdentifier) && canEdit ? (
        <TextField name="sourceIdentifier" label="Source identifier" icon={<Fingerprint className={iconClass} />} {...fieldProps} />
      ) : (
        sourceIdentifier && (
          <PropertyRow icon={<Fingerprint className={iconClass} />} label="Source identifier">
            <CopyableText value={sourceIdentifier} variant="inline" className="max-w-full font-mono text-xs" aria-label="Copy source identifier" />
          </PropertyRow>
        )
      )}
    </PropertyCard>
  )
}

export default AssetSourceCard
