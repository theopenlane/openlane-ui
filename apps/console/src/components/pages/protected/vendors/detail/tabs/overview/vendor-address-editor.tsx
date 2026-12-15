'use client'

import React from 'react'
import { useFormContext } from 'react-hook-form'
import { FormControl, FormField, FormItem, FormLabel } from '@theopenlane/ui/form'
import { Input } from '@theopenlane/ui/input'
import { cn } from '@theopenlane/ui/lib/utils'
import { AddressAutocompleteInput } from '@/components/shared/address-autocomplete-input/address-autocomplete-input'
import { useNotification } from '@/hooks/useNotification'
import { ADDRESS_DETAIL_FIELDS, ADDRESS_LINE1_FIELD } from '@/utils/address'
import { type EditVendorFormData } from '../../../hooks/use-form-schema'

export const VendorAddressEditor: React.FC = () => {
  const { control, getValues, setValue } = useFormContext<EditVendorFormData>()
  const { errorNotification } = useNotification()

  return (
    <div className="space-y-3">
      <FormField
        control={control}
        name="address.line1"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{ADDRESS_LINE1_FIELD.label}</FormLabel>
            <FormControl>
              <AddressAutocompleteInput
                value={field.value ?? ''}
                onChange={field.onChange}
                onAddressResolved={(resolved) => setValue('address', { ...resolved, line2: resolved.line2 || getValues('address.line2') || '' }, { shouldDirty: true })}
                onResolveError={() =>
                  errorNotification({
                    title: 'Error',
                    description: 'Could not load the details for the selected address, please fill it in manually.',
                  })
                }
              />
            </FormControl>
          </FormItem>
        )}
      />
      <div className="grid grid-cols-1 gap-3 @sm:grid-cols-2">
        {ADDRESS_DETAIL_FIELDS.map(({ part, label, placeholder }) => (
          <FormField
            key={part}
            control={control}
            name={`address.${part}`}
            render={({ field }) => (
              <FormItem className={cn(part === 'line2' && '@sm:col-span-2')}>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value ?? ''} placeholder={placeholder} />
                </FormControl>
              </FormItem>
            )}
          />
        ))}
      </div>
    </div>
  )
}
