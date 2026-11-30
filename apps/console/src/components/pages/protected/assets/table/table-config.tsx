import { defineFilterFields } from '@/types'
import { ObjectNames } from '@repo/codegen/src/type-names'
import React from 'react'
import NameField from '../create/form/fields/name-field'
import { AssetAssetType, type AssetQuery, AssetSourceType, AssetOrderField, type AssetWhereInput } from '@repo/codegen/src/schema'
import DescriptionField from '../create/form/fields/description-field'
import { AdditionalFields } from '../create/form/fields/additional-fields'
import Properties from '../create/form/fields/properties'
import { FilterIcons } from '@/components/shared/enum-mapper/filter-icons'
import { enumToOptions } from '@/components/shared/enum-mapper/common-enum'
import { type AssetFieldProps, type EnumOptions, type EnumCreateHandlers } from './types'
import { enumToSortFields } from '@/components/shared/crud-base/utils'
import { AssetAssociationSection } from '../create/form/fields/association-section'
import { getEnvironmentFilterField, getScopeFilterField } from '@/components/shared/table-filter/scope-environment-filter-fields'
import { type TQuickFilter } from '@/components/shared/table-filter/table-filter-helper'
import { type TNullState } from '@/components/shared/table-filter/null-filter'
import { identityFilterKey } from '@/components/shared/table-filter/where-generator'
import { VENDOR_ENTITY_TYPE_WHERE } from '@/lib/graphql-hooks/entity'
import { isStringArray } from '@/utils/type-guards'

export const formId = 'edit' + ObjectNames.ASSET

export const breadcrumbs = [
  { label: 'Home', href: '/dashboard' },
  { label: 'Registry', href: '/registry' },
  { label: 'Assets', href: '/registry/assets' },
]

const VENDOR_FILTER_KEY = 'vendor'

const ASSET_HAS_VENDOR_WHERE: AssetWhereInput = { hasEntitiesWith: [VENDOR_ENTITY_TYPE_WHERE] }

const VENDOR_NULL_STATE_WHERE: Record<`${typeof VENDOR_FILTER_KEY}${TNullState}`, AssetWhereInput> = {
  vendorIsNil: { not: ASSET_HAS_VENDOR_WHERE },
  vendorNotNil: ASSET_HAS_VENDOR_WHERE,
}

const isVendorNullStateKey = (key: string): key is keyof typeof VENDOR_NULL_STATE_WHERE => Object.hasOwn(VENDOR_NULL_STATE_WHERE, key)

export const mapAssetFilterKey = (key: string, value: unknown): AssetWhereInput => {
  if (key === VENDOR_FILTER_KEY) return isStringArray(value) ? { hasEntitiesWith: [{ idIn: value }] } : {}
  if (isVendorNullStateKey(key)) return VENDOR_NULL_STATE_WHERE[key]
  return identityFilterKey<AssetWhereInput>(key, value)
}

const assetOwnedByWhere = (userId: string) => {
  const ownedByUser = { internalOwnerUserID: userId } satisfies AssetWhereInput
  const ownedByUsersGroup = { hasInternalOwnerGroupWith: [{ hasMembersWith: [{ userID: userId }] }] } satisfies AssetWhereInput
  const ownedByUsersPersonnel = { hasInternalOwnerIdentityHolderWith: [{ userID: userId }] } satisfies AssetWhereInput
  return { or: [ownedByUser, ownedByUsersGroup, ownedByUsersPersonnel] }
}

export const getAssetQuickFilters = (userId: string | undefined): TQuickFilter[] => [
  { label: 'Contains PII', key: 'containsPii', type: 'boolean', isActive: false },
  ...(userId
    ? [
        {
          label: 'Owned by Me',
          key: 'ownedByMe',
          type: 'custom' as const,
          isActive: false,
          getCondition: () => assetOwnedByWhere(userId),
        },
      ]
    : []),
]

export const getFilterFields = (enumOptions: EnumOptions) =>
  defineFilterFields<AssetWhereInput, typeof VENDOR_FILTER_KEY, typeof VENDOR_FILTER_KEY>()([
    {
      key: VENDOR_FILTER_KEY,
      label: 'Vendor',
      type: 'dropdownSearchMultiselect',
      icon: FilterIcons.Vendor,
      options: enumOptions.vendorFilterOptions ?? [],
      nullableKey: VENDOR_FILTER_KEY,
    },
    {
      key: 'assetTypeIn',
      label: 'Asset Type',
      type: 'multiselect',
      icon: FilterIcons.Type,
      options: enumToOptions(AssetAssetType),
    },
    {
      key: 'assetSubtypeNameIn',
      label: 'Subtype',
      type: 'multiselect',
      options: enumOptions.assetSubtypeOptions,
      icon: FilterIcons.Subcategory,
    },
    {
      key: 'sourceTypeIn',
      label: 'Source Type',
      type: 'multiselect',
      icon: FilterIcons.Source,
      options: enumToOptions(AssetSourceType),
    },
    {
      key: 'containsPii',
      label: 'Contains PII',
      type: 'radio',
      icon: FilterIcons.ID,
      radioOptions: [
        { value: true, label: 'Has PII' },
        { value: false, label: 'No PII' },
      ],
    },
    {
      key: 'accessModelNameIn',
      label: 'Access Model',
      type: 'multiselect',
      options: enumOptions.accessModelOptions,
      icon: FilterIcons.Access,
    },
    {
      key: 'assetDataClassificationNameIn',
      label: 'Data Classification',
      type: 'multiselect',
      options: enumOptions.assetDataClassificationOptions,
      icon: FilterIcons.Category,
    },
    {
      key: 'costCenterContains',
      label: 'Cost Center',
      type: 'text',
      icon: FilterIcons.Team,
    },
    {
      key: 'criticalityNameIn',
      label: 'Criticality',
      type: 'multiselect',
      icon: FilterIcons.Criticality,
      options: enumOptions.criticalityOptions,
    },
    {
      key: 'encryptionStatusNameIn',
      label: 'Encryption Status',
      type: 'multiselect',
      icon: FilterIcons.Security,
      options: enumOptions.encryptionStatusOptions,
    },
    getEnvironmentFilterField(enumOptions.environmentOptions),
    getScopeFilterField(enumOptions.scopeOptions),
    {
      key: 'physicalLocationContains',
      label: 'Physical Location',
      type: 'text',
      icon: FilterIcons.Location,
    },
    {
      key: 'securityTierNameIn',
      label: 'Security Tier',
      type: 'multiselect',
      icon: FilterIcons.Tier,
      options: enumOptions.securityTierOptions,
    },
    {
      key: 'regionContains',
      label: 'Region',
      type: 'text',
      icon: FilterIcons.Region,
    },
    {
      key: 'tagsHas',
      label: 'Tags',
      type: 'dropdownSearchSingleSelect',
      icon: FilterIcons.Status,
      options: enumOptions.tagOptions,
    },
  ])

export const ASSETS_SORT_FIELDS = enumToSortFields(AssetOrderField)
export const visibilityFields = {
  id: false,
  name: false,
  displayName: true,
  description: false,
  accessModelName: false,
  assetDataClassificationName: false,
  assetSubtypeName: false,
  assetType: true,
  costCenter: false,
  cpe: false,
  criticalityName: false,
  containsPii: true,
  encryptionStatusName: false,
  environmentName: true,
  estimatedMonthlyCost: false,
  identifier: false,
  physicalLocation: false,
  purchaseDate: false,
  region: false,
  scopeName: true,
  securityTierName: false,
  sourceIdentifier: false,
  sourceType: false,
  tags: false,
  vendors: false,
  updatedAt: true,
  updatedBy: false,
  website: false,
}

export const getFieldsToRender = (props: AssetFieldProps, enumOptions: EnumOptions, enumCreateHandlers?: EnumCreateHandlers) => {
  return (
    <div className="mr-6">
      <div className="flex flex-row items-center mb-6">
        <div className="min-w-[300px]">
          <NameField
            isEditing={props.isEditing}
            isEditAllowed={props.isEditAllowed}
            initialValue={props.isCreate ? '' : (props.data?.name ?? '')}
            internalEditing={props.internalEditing}
            setInternalEditing={props.setInternalEditing}
            handleUpdateField={props.handleUpdateField}
          />
        </div>
        <div className="ml-20 mt-6">
          <Properties
            isEditing={props.isEditing}
            isEditAllowed={props.isEditAllowed}
            data={props.data as AssetQuery['asset'] | undefined}
            internalEditing={props.internalEditing}
            setInternalEditing={props.setInternalEditing}
            handleUpdateField={props.handleUpdateField}
          />
        </div>
      </div>
      <DescriptionField
        key={props.isCreate ? 'create-description' : `${props.data?.id}-description`}
        isEditing={props.isEditing}
        isCreate={props.isCreate}
        initialValue={props.isCreate ? '' : (props.data?.description ?? '')}
      />
      <AdditionalFields
        isEditing={props.isEditing}
        isEditAllowed={props.isEditAllowed}
        isCreate={props.isCreate}
        data={props.data}
        internalEditing={props.internalEditing}
        setInternalEditing={props.setInternalEditing}
        handleUpdateField={props.handleUpdateField}
        enumOptions={enumOptions}
        enumCreateHandlers={enumCreateHandlers}
      />
      <AssetAssociationSection data={props.data} isEditing={props.isEditing} isCreate={props.isCreate} isEditAllowed={props.isEditAllowed} />
    </div>
  )
}
