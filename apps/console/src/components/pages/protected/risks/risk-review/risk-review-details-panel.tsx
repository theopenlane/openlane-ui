'use client'

import React, { useMemo } from 'react'
import { type UseFormReturn } from 'react-hook-form'
import { Panel } from '@theopenlane/ui/panel'
import { Input } from '@theopenlane/ui/input'
import { FormControl, FormField, FormItem, FormLabel, FormMessage, useFormField } from '@theopenlane/ui/form'
import PlateEditor from '@/components/shared/plate/plate-editor'
import { usePlateHydration } from '@/components/shared/plate/usePlateHydration'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import { ReadOnlyField } from '@/components/shared/read-only-field/read-only-field'
import { CreatableCustomTypeEnumSelect } from '@/components/shared/custom-type-enum-select/creatable-custom-type-enum-select'
import { REVIEW_CLASSIFICATION_ENUM, REVIEW_KIND_ENUM, useCreatableEnumOptions } from '@/lib/graphql-hooks/custom-type-enum'
import { type RiskReviewFormData } from './use-risk-review-form-schema'

const SUMMARY_PLACEHOLDER = 'One line for the review history, e.g. Residual risk lowered after JIT access rollout'
const DETAILS_PLACEHOLDER = 'Describe what you checked, how treatment is going, and what changed in exposure since the last review...'

const LabelledEnumSelect: React.FC<Omit<React.ComponentProps<typeof CreatableCustomTypeEnumSelect>, 'triggerId'>> = (props) => {
  const { formItemId } = useFormField()
  return <CreatableCustomTypeEnumSelect {...props} triggerId={formItemId} />
}

type TRiskReviewDetailsEditorProps = {
  form: UseFormReturn<RiskReviewFormData>
  savedDetails: string
}

export const RiskReviewDetailsEditor: React.FC<TRiskReviewDetailsEditorProps> = ({ form, savedDetails }) => {
  const hydrate = usePlateHydration(form)
  const classification = useCreatableEnumOptions(REVIEW_CLASSIFICATION_ENUM)
  const category = useCreatableEnumOptions(REVIEW_KIND_ENUM)
  const enumFields = [
    { name: 'reviewClassificationName', label: 'Classification', options: classification },
    { name: 'reviewKindName', label: 'Category', options: category },
  ] as const

  return (
    <Panel className="@container flex flex-col gap-3 p-4">
      <p className="text-lg font-medium">Review</p>
      <FormField
        control={form.control}
        name="title"
        render={({ field }) => (
          <FormItem>
            <FormLabel required>Title</FormLabel>
            <FormControl>
              <Input {...field} className="w-full" placeholder="Review title" />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <div className="grid gap-3 @md:grid-cols-2">
        {enumFields.map(({ name, label, options }) => (
          <FormField
            key={name}
            control={form.control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <LabelledEnumSelect
                  itemLabel={label.toLowerCase()}
                  value={field.value ?? ''}
                  options={options.enumOptions}
                  onCreateOption={options.onCreateOption}
                  allowCreate={options.canCreate}
                  onValueChange={field.onChange}
                  clearable
                  triggerClassName="w-full"
                />
              </FormItem>
            )}
          />
        ))}
      </div>
      <FormField
        control={form.control}
        name="summary"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Summary</FormLabel>
            <FormControl>
              <Input {...field} value={field.value ?? ''} className="w-full" placeholder={SUMMARY_PLACEHOLDER} />
            </FormControl>
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="details"
        render={({ field }) => (
          <FormItem>
            <p className="text-sm font-medium">Description</p>
            <PlateEditor onChange={field.onChange} onHydrate={hydrate(field.name)} initialValue={savedDetails} placeholder={DETAILS_PLACEHOLDER} ariaLabel="Description" />
          </FormItem>
        )}
      />
    </Panel>
  )
}

type TRiskReviewDetailsSummaryProps = {
  responsibility: React.ReactNode
  classification?: React.ReactNode
  category?: React.ReactNode
  summary?: string | null
  details?: string | null
}

export const RiskReviewDetailsSummary: React.FC<TRiskReviewDetailsSummaryProps> = ({ responsibility, classification, category, summary, details }) => {
  const { convertToReadOnly } = usePlateEditor()
  const description = useMemo(() => (details ? convertToReadOnly(details) : null), [details, convertToReadOnly])

  return (
    <Panel className="@container flex flex-col gap-4 p-4">
      <p className="text-lg font-medium">Review</p>
      {responsibility}
      <div className="grid gap-4 @md:grid-cols-2">
        <ReadOnlyField label="Classification">{classification}</ReadOnlyField>
        <ReadOnlyField label="Category">{category}</ReadOnlyField>
      </div>
      <ReadOnlyField label="Summary">{summary?.trim() ? <p className="whitespace-pre-wrap break-words">{summary}</p> : null}</ReadOnlyField>
      <ReadOnlyField label="Description">{description ? <div className="whitespace-pre-wrap break-words">{description}</div> : null}</ReadOnlyField>
    </Panel>
  )
}
