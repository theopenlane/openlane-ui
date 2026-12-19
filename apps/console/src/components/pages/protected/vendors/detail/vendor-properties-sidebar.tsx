'use client'

import React, { useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { type UpdateEntityInput, type EntityQuery, EntityEntityStatus, EntityFrequency } from '@repo/codegen/src/schema'
import { ResponsibilityField } from '@/components/shared/crud-base/form-fields/responsibility-field'
import { SelectField } from '@/components/shared/crud-base/form-fields/select-field'
import { TextField } from '@/components/shared/crud-base/form-fields/text-field'
import { CurrencySelect } from '@/components/shared/currency-select/currency-select'
import { DateField } from '@/components/shared/crud-base/form-fields/date-field'
import { CheckboxField } from '@/components/shared/crud-base/form-fields/checkbox-field'
import { AuditPropertyRows } from '@/components/shared/property-row/audit-property-rows'
import { PropertyCard } from '@/components/shared/property-row/property-card'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import { TagsPropertyRow } from '@/components/shared/property-row/tags-property-row'
import { enumToOptions } from '@/components/shared/enum-mapper/common-enum'
import { ENTITY_CATEGORY_ENUM, ENTITY_RELATIONSHIP_STATE_ENUM, useCreatableEnumOptions } from '@/lib/graphql-hooks/custom-type-enum'
import { formatDate } from '@/utils/date'
import { type EditVendorFormData } from '../hooks/use-form-schema'
import {
  UserRound,
  UserRoundCheck,
  Binoculars,
  Maximize2,
  Radio,
  CalendarClock,
  CalendarDays,
  CalendarX,
  Hourglass,
  Receipt,
  RefreshCw,
  Repeat,
  Banknote,
  Globe,
  Handshake,
  Folder,
} from 'lucide-react'
import { VendorStatusIconMapper } from '@/components/shared/enum-mapper/vendor-enum'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'

const iconClass = 'h-4 w-4'

interface VendorPropertiesSidebarProps {
  data: EntityQuery['entity']
  isEditing: boolean
  handleUpdate: (input: UpdateEntityInput, options?: TPersistOptions) => Promise<void>
  canEdit: boolean
}

const VendorPropertiesSidebar: React.FC<VendorPropertiesSidebarProps> = ({ data, isEditing, handleUpdate, canEdit: canEditVendor }) => {
  const [internalEditing, setInternalEditing] = useState<string | null>(null)
  const { control, setValue } = useFormContext<EditVendorFormData>()
  const persistField = usePersistFormField<EditVendorFormData>()

  const { enumOptions: environmentOptions, onCreateOption: createEnvironment } = useCreatableEnumOptions({ field: 'environment' })
  const { enumOptions: scopeOptions, onCreateOption: createScope } = useCreatableEnumOptions({ field: 'scope' })
  const { enumOptions: relationshipStateOptions, onCreateOption: createRelationshipState } = useCreatableEnumOptions(ENTITY_RELATIONSHIP_STATE_ENUM)
  const { enumOptions: categoryOptions, onCreateOption: createCategory } = useCreatableEnumOptions(ENTITY_CATEGORY_ENUM)
  const spendCurrency = useWatch({ control, name: 'spendCurrency' })

  const handleSpendCurrencyChange = (code: string) => {
    if (isEditing) {
      setValue('spendCurrency', code, { shouldDirty: true })
      return
    }
    void persistField('spendCurrency', code, (options) => handleUpdate({ spendCurrency: code }, options))
  }

  const entityStatusOptions = enumToOptions(EntityEntityStatus)
  const reviewFrequencyOptions = enumToOptions(EntityFrequency)

  const sharedFieldProps = {
    isEditing,
    isEditAllowed: canEditVendor,
    isCreate: false,
    data,
    internalEditing,
    setInternalEditing,
    handleUpdate,
    layout: 'property-row' as const,
  }

  return (
    <>
      <PropertyCard>
        <ResponsibilityField
          name="internalOwner"
          fieldBaseName="internalOwner"
          label="Owner"
          icon={<UserRound className={iconClass} />}
          layout="property-row"
          isEditing={isEditing}
          isEditAllowed={canEditVendor}
          isCreate={false}
          internalEditing={internalEditing}
          setInternalEditing={setInternalEditing}
          handleUpdate={(input) => handleUpdate(input as UpdateEntityInput)}
        />

        <ResponsibilityField
          name="reviewedBy"
          fieldBaseName="reviewedBy"
          label="Reviewer"
          icon={<UserRoundCheck className={iconClass} />}
          layout="property-row"
          isEditing={isEditing}
          isEditAllowed={canEditVendor}
          isCreate={false}
          internalEditing={internalEditing}
          setInternalEditing={setInternalEditing}
          handleUpdate={(input) => handleUpdate(input as UpdateEntityInput)}
        />

        <SelectField
          name="status"
          label="Status"
          icon={<Binoculars className={iconClass} />}
          options={entityStatusOptions}
          useCustomDisplay={false}
          renderValue={(value) => (
            <div className="flex items-center space-x-2 text-sm">
              {VendorStatusIconMapper[value as EntityEntityStatus]}
              <span>{getEnumLabel(value)}</span>
            </div>
          )}
          {...sharedFieldProps}
        />

        <SelectField
          name="entityRelationshipStateName"
          label="Relationship State"
          icon={<Handshake className={iconClass} />}
          options={relationshipStateOptions}
          onCreateOption={createRelationshipState}
          {...sharedFieldProps}
        />

        <SelectField name="environmentName" label="Environment" icon={<Maximize2 className={iconClass} />} options={environmentOptions} onCreateOption={createEnvironment} {...sharedFieldProps} />

        <SelectField name="scopeName" label="Scope" icon={<Radio className={iconClass} />} options={scopeOptions} onCreateOption={createScope} {...sharedFieldProps} />

        <SelectField name="entityCategoryName" label="Category" icon={<Folder className={iconClass} />} options={categoryOptions} onCreateOption={createCategory} {...sharedFieldProps} />

        <SelectField name="reviewFrequency" label="Review Frequency" icon={<RefreshCw className={iconClass} />} options={reviewFrequencyOptions} {...sharedFieldProps} />

        <TextField name="nextReviewAt" label="Next Review Date" icon={<CalendarDays className={iconClass} />} type="date" {...sharedFieldProps} />

        <PropertyRow icon={<CalendarDays className={iconClass} />} label="Last Reviewed">
          {data.lastReviewedAt && formatDate(data.lastReviewedAt)}
        </PropertyRow>

        <TextField name="statusPageURL" label="Status Page" icon={<Globe className={iconClass} />} type="link" {...sharedFieldProps} />

        <AuditPropertyRows record={data} />

        <TagsPropertyRow savedTags={data.tags} isEditing={isEditing} canEdit={canEditVendor} internalEditing={internalEditing} setInternalEditing={setInternalEditing} handleUpdate={handleUpdate} />
      </PropertyCard>

      <PropertyCard title="Contract">
        <DateField name="contractStartDate" label="Start Date" icon={<CalendarDays className={iconClass} />} {...sharedFieldProps} />
        <DateField name="contractEndDate" label="End Date" icon={<CalendarX className={iconClass} />} {...sharedFieldProps} />
        <DateField name="contractRenewalAt" label="Renewal Date" icon={<CalendarClock className={iconClass} />} {...sharedFieldProps} />
        <TextField name="terminationNoticeDays" label="Termination Notice Days" icon={<Hourglass className={iconClass} />} type="integer" {...sharedFieldProps} />
        <TextField
          name="annualSpend"
          label="Spend"
          type="currency"
          currency={spendCurrency}
          leadingAdornment={<CurrencySelect value={spendCurrency} onChange={handleSpendCurrencyChange} />}
          icon={<Banknote className={iconClass} />}
          {...sharedFieldProps}
        />
        <TextField name="billingModel" label="Billing Model" icon={<Receipt className={iconClass} />} {...sharedFieldProps} />
        <CheckboxField name="autoRenews" label="Auto Renews" icon={<Repeat className={iconClass} />} {...sharedFieldProps} />
      </PropertyCard>
    </>
  )
}

export default VendorPropertiesSidebar
