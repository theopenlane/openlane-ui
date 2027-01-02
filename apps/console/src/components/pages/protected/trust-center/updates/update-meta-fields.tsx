'use client'

import { useId } from 'react'
import { Controller, type UseFormReturn, useWatch } from 'react-hook-form'
import { NoteTrustCenterUpdateType } from '@repo/codegen/src/schema'
import { FormMessage } from '@theopenlane/ui/form'
import { Label } from '@theopenlane/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { DateInput } from '../shared/date-input'
import { UPDATE_TYPE_OPTIONS } from '../shared/service-options'
import { type UpdateFormValues } from './update-schema'

const PUBLIC = 'PUBLIC'
const PRIVATE = 'PRIVATE'

interface UpdateMetaFieldsProps {
  form: UseFormReturn<UpdateFormValues>
}

export const UpdateMetaFields = ({ form }: UpdateMetaFieldsProps) => {
  const { control, formState, trigger } = form
  const displayDateId = useId()
  const updateType = useWatch({ control, name: 'updateType' })
  const isComplianceProgress = updateType === NoteTrustCenterUpdateType.COMPLIANCE_PROGRESS

  return (
    <div className="grid grid-cols-1 gap-4 pt-4 md:grid-cols-3">
      <div className="flex flex-col gap-2">
        <Label>Update type</Label>
        <Controller
          control={control}
          name="updateType"
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={(value) => {
                field.onChange(value)
                if (formState.errors.displayDate) void trigger('displayDate')
              }}
            >
              <SelectTrigger aria-label="Update type" className="bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {UPDATE_TYPE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label id={`${displayDateId}-label`} htmlFor={displayDateId}>
          {isComplianceProgress ? 'Date accomplished' : 'Display date'}
        </Label>
        <Controller
          control={control}
          name="displayDate"
          render={({ field }) => <DateInput id={displayDateId} labelId={`${displayDateId}-label`} name={field.name} value={field.value} onChange={field.onChange} />}
        />
        <FormMessage error={formState.errors.displayDate} />
      </div>

      <div className="flex flex-col gap-2">
        <Label>Visibility</Label>
        <Controller
          control={control}
          name="isPublic"
          render={({ field }) => (
            <Select value={field.value ? PUBLIC : PRIVATE} onValueChange={(value) => field.onChange(value === PUBLIC)}>
              <SelectTrigger aria-label="Visibility" className="bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={PUBLIC}>Public</SelectItem>
                <SelectItem value={PRIVATE}>Private</SelectItem>
              </SelectContent>
            </Select>
          )}
        />
      </div>

      <p className="text-xs text-muted-foreground md:col-span-3">
        Private updates are visible only to people with approved document access, in the browser or through the API. Subscribers are not emailed about them.
      </p>
    </div>
  )
}
