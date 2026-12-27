'use client'

import React from 'react'
import { Boxes, Tags, Fingerprint, Globe, Layers, Monitor, Shapes } from 'lucide-react'
import { SelectField } from '@/components/shared/crud-base/form-fields/select-field'
import { TextField } from '@/components/shared/crud-base/form-fields/text-field'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { Link } from '@/components/shared/link/link'
import ObjectSheetLink from '@/components/shared/object-sheet-link/object-sheet-link'
import { ObjectAssociationNodeEnum } from '@/components/shared/object-association/types/object-association-types'
import { useOpenObjectSheet } from '@/providers/sheet-navigation-provider'
import { AuditPropertyRows } from '@/components/shared/property-row/audit-property-rows'
import { PropertyCard } from '@/components/shared/property-row/property-card'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import { TagsPropertyRow } from '@/components/shared/property-row/tags-property-row'
import { type EnumCreateHandlers, type EnumOptions } from '../table/types'
import { type AssetRelationships } from '@/lib/graphql-hooks/asset-detail'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { assetRowFieldProps, type TAssetSectionProps } from './asset-field-props'
import { getHrefForObjectType } from '@/utils/getHrefForObjectType'

const iconClass = 'h-4 w-4'

type TAssetPropertiesCardProps = TAssetSectionProps & {
  enumOpts: EnumOptions
  enumCreateHandlers: EnumCreateHandlers
  relationships: AssetRelationships | undefined
}

const AssetPropertiesCard: React.FC<TAssetPropertiesCardProps> = ({ enumOpts, enumCreateHandlers, relationships, ...sectionProps }) => {
  const { asset, ...tagsProps } = sectionProps
  const openObjectSheet = useOpenObjectSheet()
  const fieldProps = assetRowFieldProps(sectionProps)
  const platforms = getNodes(relationships?.platforms)
  const systems = getNodes(relationships?.systemDetails)

  return (
    <PropertyCard>
      <TextField name="identifier" label="Identifier" icon={<Fingerprint className={iconClass} />} {...fieldProps} />
      <SelectField
        name="assetType"
        label="Type"
        icon={<Shapes className={iconClass} />}
        options={enumOpts.assetTypeOptions}
        useCustomDisplay={false}
        renderValue={(value) => getEnumLabel(value)}
        {...fieldProps}
      />
      <SelectField
        name="assetSubtypeName"
        label="Subtype"
        icon={<Boxes className={iconClass} />}
        options={enumOpts.assetSubtypeOptions}
        onCreateOption={enumCreateHandlers.assetSubtypeName}
        {...fieldProps}
      />
      {platforms.length > 0 && (
        <PropertyRow icon={<Layers className={iconClass} />} label="Platform">
          <span className="flex flex-col items-start gap-1">
            {platforms.map(({ id, name }) => (
              <Link key={id} href={getHrefForObjectType('platforms', { id })} prefetch={false}>
                {name}
              </Link>
            ))}
          </span>
        </PropertyRow>
      )}
      {systems.length > 0 && (
        <PropertyRow icon={<Monitor className={iconClass} />} label="System">
          <span className="flex flex-col items-start gap-1">
            {systems.map(({ id, systemName }) => (
              <ObjectSheetLink key={id} id={id} kind={ObjectAssociationNodeEnum.SYSTEM_DETAIL} label={systemName} onOpenSheet={openObjectSheet} />
            ))}
          </span>
        </PropertyRow>
      )}
      {!!asset.categories?.length && (
        <PropertyRow icon={<Tags className={iconClass} />} label="Categories">
          {asset.categories.join(', ')}
        </PropertyRow>
      )}
      <TextField name="website" label="Website" type="link" icon={<Globe className={iconClass} />} {...fieldProps} />
      <AuditPropertyRows record={asset} />
      <TagsPropertyRow savedTags={asset.tags} {...tagsProps} />
    </PropertyCard>
  )
}

export default AssetPropertiesCard
