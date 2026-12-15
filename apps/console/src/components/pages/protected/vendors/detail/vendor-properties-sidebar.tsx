'use client'

import { activatable } from '@theopenlane/ui/lib/a11y'
import React, { useMemo, useState } from 'react'
import { useFormContext, useWatch, Controller } from 'react-hook-form'
import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { Card } from '@theopenlane/ui/cardpanel'
import MultipleSelector from '@theopenlane/ui/multiple-selector'
import { type UpdateEntityInput, type EntityQuery, EntityEntityStatus, EntityFrequency } from '@repo/codegen/src/schema'
import { ResponsibilityField } from '@/components/shared/crud-base/form-fields/responsibility-field'
import { SelectField } from '@/components/shared/crud-base/form-fields/select-field'
import { TextField } from '@/components/shared/crud-base/form-fields/text-field'
import { CurrencySelect } from '@/components/shared/currency-select/currency-select'
import { DateField } from '@/components/shared/crud-base/form-fields/date-field'
import { CheckboxField } from '@/components/shared/crud-base/form-fields/checkbox-field'
import { enumToOptions } from '@/components/shared/enum-mapper/common-enum'
import { ENTITY_CATEGORY_ENUM, ENTITY_RELATIONSHIP_STATE_ENUM, useCreatableEnumOptions } from '@/lib/graphql-hooks/custom-type-enum'
import { useGetTags } from '@/lib/graphql-hooks/tag-definition'
import { formatDate } from '@/utils/date'
import TagChip from '@/components/shared/tag-chip.tsx/tag-chip'
import useStringArrayInlineEdit from '@/hooks/useStringArrayInlineEdit'
import { type EditVendorFormData } from '../hooks/use-form-schema'
import { UserRound, UserRoundCheck, Binoculars, Maximize2, Radio, CalendarDays, RefreshCw, Banknote, Tag, Globe, Handshake, Folder } from 'lucide-react'
import { VendorStatusIconMapper } from '@/components/shared/enum-mapper/vendor-enum'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'

const iconClass = 'h-4 w-4 text-muted-foreground'

interface VendorPropertiesSidebarProps {
  data: EntityQuery['entity']
  isEditing: boolean
  handleUpdate: (input: UpdateEntityInput, options?: TPersistOptions) => Promise<void>
  canEdit: boolean
}

const VendorPropertiesSidebar: React.FC<VendorPropertiesSidebarProps> = ({ data, isEditing, handleUpdate, canEdit: canEditVendor }) => {
  const [internalEditing, setInternalEditing] = useState<string | null>(null)
  const { control, watch, resetField, setValue } = useFormContext<EditVendorFormData>()
  const persistField = usePersistFormField<EditVendorFormData>()

  const { enumOptions: environmentOptions, onCreateOption: createEnvironment } = useCreatableEnumOptions({ field: 'environment' })
  const { enumOptions: scopeOptions, onCreateOption: createScope } = useCreatableEnumOptions({ field: 'scope' })
  const { enumOptions: relationshipStateOptions, onCreateOption: createRelationshipState } = useCreatableEnumOptions(ENTITY_RELATIONSHIP_STATE_ENUM)
  const { enumOptions: categoryOptions, onCreateOption: createCategory } = useCreatableEnumOptions(ENTITY_CATEGORY_ENUM)
  const { tagOptions } = useGetTags()

  const tags = watch('tags')
  const spendCurrency = useWatch({ control, name: 'spendCurrency' })

  const handleSpendCurrencyChange = (code: string) => {
    if (isEditing) {
      setValue('spendCurrency', code, { shouldDirty: true })
      return
    }
    void persistField('spendCurrency', code, (options) => handleUpdate({ spendCurrency: code }, options))
  }
  const tagValues = useMemo(() => {
    return (tags ?? []).filter((item: string): item is string => typeof item === 'string').map((item: string) => ({ value: item, label: item }))
  }, [tags])

  const tagsDraft = useMemo(() => tagValues.map((item) => item.value), [tagValues])

  const {
    isEditing: tagsEditing,
    beginEditing: beginTagsEditing,
    triggerRef: tagsTriggerRef,
    popoverRef: tagsPopoverRef,
  } = useStringArrayInlineEdit({
    draft: tagsDraft,
    persisted: data?.tags,
    onCommit: (next) => {
      void persistField('tags', next, (options) => handleUpdate({ tags: next }, options))
    },
    onCancel: () => {
      resetField('tags')
    },
  })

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
    layout: 'horizontal' as const,
    labelClassName: 'text-muted-foreground',
  }

  return (
    <>
      <Card className="p-4 bg-card rounded-xl shadow-xs">
        <h3 className="text-lg font-medium mb-4">Properties</h3>
        <div className="flex flex-col gap-3">
          <ResponsibilityField
            name="internalOwner"
            fieldBaseName="internalOwner"
            label="Owner"
            icon={<UserRound className={iconClass} />}
            layout="horizontal"
            labelClassName="text-muted-foreground"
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
            layout="horizontal"
            labelClassName="text-muted-foreground"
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

          <div className="flex items-center justify-between gap-4 narrow-rail:rail-row-stacked">
            <div className="flex items-center gap-2 shrink-0">
              <CalendarDays className={iconClass} />
              <span className="text-base text-muted-foreground">Last Updated</span>
            </div>
            <span className="text-sm py-2 px-1">{formatDate(data?.updatedAt)}</span>
          </div>

          <div className="flex items-center justify-between gap-4 narrow-rail:rail-row-stacked">
            <div className="flex items-center gap-2 shrink-0">
              <CalendarDays className={iconClass} />
              <span className="text-base text-muted-foreground">Last Reviewed</span>
            </div>
            <span className="text-sm py-2 px-1">{formatDate(data?.lastReviewedAt)}</span>
          </div>

          <TextField name="statusPageURL" label="Status Page" icon={<Globe className={iconClass} />} type="link" {...sharedFieldProps} />

          <div className={`flex ${isEditing || tagsEditing ? 'flex-col gap-2' : 'items-center justify-between gap-4 narrow-rail:rail-row-stacked'}`}>
            <div className="flex items-center gap-2 shrink-0">
              <Tag className={iconClass} />
              <span className="text-base text-muted-foreground">Tags</span>
            </div>

            <div ref={tagsTriggerRef} className="w-full">
              {isEditing || tagsEditing ? (
                <div ref={tagsPopoverRef}>
                  <Controller
                    name="tags"
                    control={control}
                    render={({ field }) => (
                      <MultipleSelector
                        options={tagOptions}
                        hideClearAllButton
                        className="w-full"
                        placeholder="Add tag..."
                        creatable
                        value={tagValues}
                        onChange={(selectedOptions) => {
                          const newTags = selectedOptions.map((opt) => opt.value)
                          field.onChange(newTags)
                        }}
                      />
                    )}
                  />
                </div>
              ) : (
                <div
                  className={`text-sm py-2 rounded-md px-1 w-full hover:bg-accent ${canEditVendor ? 'cursor-pointer' : ''}`}
                  {...activatable(() => {
                    if (canEditVendor && !isEditing) beginTagsEditing()
                  })}
                >
                  {data?.tags?.length ? (
                    <div className="flex gap-2 flex-wrap justify-end">
                      {data.tags.map((tag) => (
                        <TagChip key={tag} tag={tag} />
                      ))}
                    </div>
                  ) : (
                    <span className="text-muted-foreground text-sm italic">No tags</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-4 bg-card rounded-xl shadow-xs">
        <h3 className="text-lg font-medium mb-4">Contract</h3>
        <div className="flex flex-col gap-3">
          <DateField name="contractStartDate" label="Start Date" {...sharedFieldProps} />
          <DateField name="contractEndDate" label="End Date" {...sharedFieldProps} />
          <DateField name="contractRenewalAt" label="Renewal Date" {...sharedFieldProps} />
          <TextField name="terminationNoticeDays" label="Termination Notice Days" type="integer" {...sharedFieldProps} />
          <TextField
            name="annualSpend"
            label="Spend"
            type="currency"
            currency={spendCurrency}
            leadingAdornment={<CurrencySelect value={spendCurrency} onChange={handleSpendCurrencyChange} />}
            icon={<Banknote className={iconClass} />}
            {...sharedFieldProps}
          />
          <TextField name="billingModel" label="Billing Model" {...sharedFieldProps} />
          <CheckboxField name="autoRenews" label="Auto Renews" {...sharedFieldProps} />
        </div>
      </Card>
    </>
  )
}

export default VendorPropertiesSidebar
