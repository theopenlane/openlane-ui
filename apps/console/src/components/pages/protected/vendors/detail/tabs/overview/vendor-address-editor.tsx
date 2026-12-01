'use client'

import React from 'react'
import { useFormContext } from 'react-hook-form'
import { FormControl, FormField, FormItem, FormLabel } from '@repo/ui/form'
import { Input } from '@repo/ui/input'
import { AddressAutocompleteInput } from '@/components/shared/address-autocomplete-input/address-autocomplete-input'
import { useNotification } from '@/hooks/useNotification'
import { type TAddress } from '@repo/codegen/src/address'
import { type EditVendorFormData } from '../../../hooks/use-form-schema'

type TAddressPart = Exclude<keyof TAddress, 'line1'>

const ADDRESS_PARTS: { part: TAddressPart; label: string; placeholder: string; className?: string }[] = [
  { part: 'line2', label: 'Address Line 2', placeholder: 'Apt., suite, unit number, etc.', className: 'sm:col-span-2' },
  { part: 'city', label: 'City', placeholder: 'City' },
  { part: 'state', label: 'State / Region', placeholder: 'State or region' },
  { part: 'postalCode', label: 'Postal Code', placeholder: 'Postal code' },
  { part: 'country', label: 'Country', placeholder: 'Country' },
]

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
            <FormLabel>Address Line 1</FormLabel>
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {ADDRESS_PARTS.map(({ part, label, placeholder, className }) => (
          <FormField
            key={part}
            control={control}
            name={`address.${part}`}
            render={({ field }) => (
              <FormItem className={className}>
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
