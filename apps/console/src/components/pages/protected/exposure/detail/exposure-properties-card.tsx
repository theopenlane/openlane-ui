'use client'

import React, { useState } from 'react'
import { BadgeCheck, CircleUser, Flag, Layers, Radio, ShieldOff, UserRoundCheck, UserRoundSearch } from 'lucide-react'
import { type FieldValues } from 'react-hook-form'
import { type UpdateFindingInput, type UpdateVulnerabilityInput } from '@repo/codegen/src/schema'
import { ResponsibilityField } from '@/components/shared/crud-base/form-fields/responsibility-field'
import { type ResponsibilityTarget } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'
import { SelectField } from '@/components/shared/crud-base/form-fields/select-field'
import { TextField } from '@/components/shared/crud-base/form-fields/text-field'
import { CheckboxField } from '@/components/shared/crud-base/form-fields/checkbox-field'
import { type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { useCreatableEnumOptions } from '@/lib/graphql-hooks/custom-type-enum'
import { AuditPropertyRows, type TAuditRecord } from '@/components/shared/property-row/audit-property-rows'
import { PropertyCard } from '@/components/shared/property-row/property-card'
import { PropertyRow } from '@/components/shared/property-row/property-row'

const iconClass = 'h-4 w-4'

type TExposureUpdateInput = UpdateFindingInput | UpdateVulnerabilityInput

type TExposurePropertiesCardProps<TInput extends TExposureUpdateInput> = {
  data: FieldValues & TAuditRecord & { priority?: string | null; validated?: boolean | null }
  responsibilities: Record<'owner' | 'assignee' | 'reviewer', ResponsibilityTarget<TInput>>
  blocking: { name: Extract<keyof TInput, 'blocking' | 'blocksProduction'>; value?: boolean | null }
  isEditing: boolean
  canEdit: boolean
  handleUpdate: (input: UpdateFindingInput & UpdateVulnerabilityInput, options?: TPersistOptions) => Promise<void>
}

export const ExposurePropertiesCard = <TInput extends TExposureUpdateInput>({ data, responsibilities, blocking, isEditing, canEdit, handleUpdate }: TExposurePropertiesCardProps<TInput>) => {
  const [internalEditing, setInternalEditing] = useState<string | null>(null)
  const { enumOptions: environmentOptions, onCreateOption: createEnvironment } = useCreatableEnumOptions({ field: 'environment' })
  const { enumOptions: scopeOptions, onCreateOption: createScope } = useCreatableEnumOptions({ field: 'scope' })

  const sharedFieldProps = {
    isEditing,
    isEditAllowed: canEdit,
    isCreate: false,
    data,
    internalEditing,
    setInternalEditing,
    handleUpdate,
    layout: 'property-row' as const,
  }

  const showPriority = isEditing || internalEditing === 'priority' || !!data.priority?.trim()

  return (
    <PropertyCard>
      <ResponsibilityField
        name="internalOwner"
        fieldBaseName={responsibilities.owner.fieldBaseName}
        stringFieldName={responsibilities.owner.stringFieldName}
        allowPersonnel={responsibilities.owner.allowPersonnel}
        label="Owner"
        icon={<CircleUser className={iconClass} />}
        {...sharedFieldProps}
      />
      <ResponsibilityField
        name="assignedTo"
        fieldBaseName={responsibilities.assignee.fieldBaseName}
        stringFieldName={responsibilities.assignee.stringFieldName}
        allowPersonnel={responsibilities.assignee.allowPersonnel}
        label="Assigned to"
        icon={<UserRoundCheck className={iconClass} />}
        {...sharedFieldProps}
      />
      <ResponsibilityField
        name="reviewedBy"
        fieldBaseName={responsibilities.reviewer.fieldBaseName}
        stringFieldName={responsibilities.reviewer.stringFieldName}
        allowPersonnel={responsibilities.reviewer.allowPersonnel}
        label="Reviewed by"
        icon={<UserRoundSearch className={iconClass} />}
        {...sharedFieldProps}
      />
      <SelectField name="environmentName" label="Environment" icon={<Layers className={iconClass} />} options={environmentOptions} onCreateOption={createEnvironment} {...sharedFieldProps} />
      <SelectField name="scopeName" label="Scope" icon={<Radio className={iconClass} />} options={scopeOptions} onCreateOption={createScope} {...sharedFieldProps} />
      {showPriority && <TextField name="priority" label="Priority" icon={<Flag className={iconClass} />} {...sharedFieldProps} />}
      {isEditing ? (
        <>
          <CheckboxField name="validated" label="Validated" icon={<BadgeCheck className={iconClass} />} {...sharedFieldProps} />
          <CheckboxField name={blocking.name} label="Blocks production" icon={<ShieldOff className={iconClass} />} {...sharedFieldProps} />
        </>
      ) : (
        <>
          <PropertyRow icon={<BadgeCheck className={iconClass} />} label="Validated">
            {data.validated ? 'Yes' : 'No'}
          </PropertyRow>
          <PropertyRow icon={<ShieldOff className={iconClass} />} label="Blocks production">
            {blocking.value ? 'Yes' : 'No'}
          </PropertyRow>
        </>
      )}
      <AuditPropertyRows record={data} />
    </PropertyCard>
  )
}
