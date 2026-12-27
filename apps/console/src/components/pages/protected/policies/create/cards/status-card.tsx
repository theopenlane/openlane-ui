'use client'

import React from 'react'
import { InternalPolicyFrequency } from '@repo/codegen/src/schema.ts'
import { Card } from '@theopenlane/ui/cardpanel'
import { Binoculars, Calendar, ClockArrowUp, ScanEye, ScrollText } from 'lucide-react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@theopenlane/ui/select'
import { FormControl, FormField, FormItem, FormMessage } from '@theopenlane/ui/form'
import { type CreatePolicyFormData } from '@/components/pages/protected/policies/create/hooks/use-form-schema.ts'
import { CalendarPopover } from '@theopenlane/ui/calendar-popover'
import { InternalPolicyStatusOptions } from '@/components/shared/enum-mapper/policy-enum'
import { INTERNAL_POLICY_KIND_ENUM, useCreatableEnumOptions } from '@/lib/graphql-hooks/custom-type-enum'
import { CreatableCustomTypeEnumSelect } from '@/components/shared/custom-type-enum-select/creatable-custom-type-enum-select'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import { PropertyList } from '@/components/shared/property-row/property-card'

type TStatusCardProps = {
  form: UseFormReturn<CreatePolicyFormData>
}

const StatusCard: React.FC<TStatusCardProps> = ({ form }) => {
  const statusOptions = InternalPolicyStatusOptions
  const { enumOptions, onCreateOption, isSuccess: isTypesSuccess } = useCreatableEnumOptions(INTERNAL_POLICY_KIND_ENUM)
  const reviewFrequencyOptions = Object.values(InternalPolicyFrequency).map((value) => ({
    label: value.charAt(0) + value.slice(1).toLowerCase(),
    value,
  }))

  return (
    <Card className="p-4">
      <PropertyList>
        <PropertyRow icon={<Binoculars size={16} />} label="Status">
          <Controller
            name="status"
            control={form.control}
            render={({ field }) => (
              <>
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value)
                  }}
                >
                  <SelectTrigger aria-label="Status" className="w-full">
                    {statusOptions.find((item) => item.value === field.value)?.label}
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage error={form.formState.errors.status} />
              </>
            )}
          />
        </PropertyRow>

        <PropertyRow icon={<ScanEye size={16} />} label="Approval Required">
          <Controller
            name="approvalRequired"
            control={form.control}
            render={({ field }) => (
              <>
                <Select value={String(field.value ?? false)} onValueChange={(value) => field.onChange(value === 'true')}>
                  <SelectTrigger aria-label="Approval Required" className="w-full">
                    {String(field.value ?? false)}
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">True</SelectItem>
                    <SelectItem value="false">False</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage error={form.formState.errors.approvalRequired} />
              </>
            )}
          />
        </PropertyRow>

        <PropertyRow icon={<ClockArrowUp size={16} />} label="Reviewing Frequency">
          <Controller
            name="reviewFrequency"
            control={form.control}
            render={({ field }) => (
              <>
                <Select
                  value={String(field.value ?? '')}
                  onValueChange={(value) => {
                    field.onChange(value)
                  }}
                >
                  <SelectTrigger aria-label="Reviewing Frequency" className="w-full">
                    {reviewFrequencyOptions.find((item) => item.value === field.value)?.label}
                  </SelectTrigger>
                  <SelectContent>
                    {reviewFrequencyOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage error={form.formState.errors.reviewFrequency} />
              </>
            )}
          />
        </PropertyRow>

        <PropertyRow icon={<ScrollText size={16} />} label="Policy Type">
          <FormField
            control={form.control}
            name="internalPolicyKindName"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <CreatableCustomTypeEnumSelect
                    itemLabel="policy type"
                    value={field.value || ''}
                    options={enumOptions}
                    onCreateOption={onCreateOption}
                    placeholder={isTypesSuccess ? 'Select type' : 'Loading...'}
                    disabled={!isTypesSuccess}
                    onValueChange={field.onChange}
                  />
                </FormControl>
                <FormMessage error={form.formState.errors.internalPolicyKindName} />
              </FormItem>
            )}
          />
        </PropertyRow>

        <PropertyRow icon={<Calendar size={16} />} label="Set review date">
          <Controller
            name="reviewDue"
            control={form.control}
            render={({ field }) => (
              <>
                <CalendarPopover field={field} disabledFrom={new Date()} />
                <FormMessage error={form.formState.errors.reviewDue} />
              </>
            )}
          />
        </PropertyRow>
      </PropertyList>
    </Card>
  )
}

export default StatusCard
