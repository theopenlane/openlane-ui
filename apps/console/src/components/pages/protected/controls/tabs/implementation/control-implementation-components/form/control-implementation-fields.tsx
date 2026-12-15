'use client'

import { Controller, type UseFormReturn } from 'react-hook-form'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { Label } from '@theopenlane/ui/label'
import { Input } from '@theopenlane/ui/input'
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@theopenlane/ui/form'
import { CalendarPopover } from '@theopenlane/ui/calendar-popover'
import PlateEditor from '@/components/shared/plate/plate-editor'
import { usePlateHydration } from '@/components/shared/plate/usePlateHydration'
import { ControlImplementationStatusOptions } from '@/components/shared/enum-mapper/control-enum'
import { type TFormData } from './use-form-schema'

type ControlImplementationFieldsProps = {
  form: UseFormReturn<TFormData>
  detailsInitialValue?: TFormData['details']
  titleRequired?: boolean
}

export const ControlImplementationDetailsField = ({ form, detailsInitialValue }: ControlImplementationFieldsProps) => {
  const hydrate = usePlateHydration(form)

  return (
    <div className="flex flex-col gap-2">
      <Label>Details</Label>
      <Controller control={form.control} name="details" render={({ field }) => <PlateEditor initialValue={detailsInitialValue} onChange={field.onChange} onHydrate={hydrate('details')} />} />
    </div>
  )
}

export const ControlImplementationTitleField = ({ form, required }: { form: UseFormReturn<TFormData>; required: boolean }) => (
  <FormField
    control={form.control}
    name="title"
    render={({ field }) => (
      <FormItem>
        <FormLabel required={required}>Title</FormLabel>
        <FormControl>
          <Input {...field} value={field.value ?? ''} placeholder="e.g. CC1.1 Implementation" />
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />
)

export const ControlImplementationFields = ({ form, detailsInitialValue, titleRequired = false }: ControlImplementationFieldsProps) => {
  const { control } = form

  return (
    <div className="@container p-4 border rounded-lg space-y-4">
      <ControlImplementationTitleField form={form} required={titleRequired} />
      <ControlImplementationDetailsField form={form} detailsInitialValue={detailsInitialValue} />

      <div className="grid grid-cols-1 @md:grid-cols-2 gap-4 border-t pt-4">
        <div className="flex flex-col gap-2">
          <Label>Status</Label>
          <Controller
            name="status"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {ControlImplementationStatusOptions.map((option) => (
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
          <Label>Date Implemented</Label>
          <Controller
            name="implementationDate"
            control={control}
            render={({ field }) => <CalendarPopover field={field} disabledFrom={new Date()} defaultToday buttonClassName="w-full flex justify-between items-center h-10 border-border" />}
          />
        </div>
      </div>
    </div>
  )
}
