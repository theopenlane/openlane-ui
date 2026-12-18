'use client'

import React from 'react'
import { useFormContext } from 'react-hook-form'
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@theopenlane/ui/form'
import { Input } from '@theopenlane/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { Textarea } from '@theopenlane/ui/textarea'
import { type TTrustCenterControlFormData } from './use-trust-center-control-form-schema'

type TTrustCenterControlFieldsProps = {
  categories: string[]
  isCreate?: boolean
  isDescriptionOnly?: boolean
  isDescriptionRequired?: boolean
}

const TrustCenterControlFields: React.FC<TTrustCenterControlFieldsProps> = ({ categories, isCreate = false, isDescriptionOnly = false, isDescriptionRequired = true }) => {
  const { control } = useFormContext<TTrustCenterControlFormData>()

  return (
    <div className="flex flex-col gap-4">
      {!isDescriptionOnly && (
        <FormField
          control={control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel required={isCreate}>Title</FormLabel>
              <FormControl>
                <Input {...field} value={field.value ?? ''} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
      <FormField
        control={control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel required={isDescriptionRequired}>Description</FormLabel>
            <FormControl>
              <Textarea {...field} value={field.value ?? ''} rows={5} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      {!isDescriptionOnly && (
        <FormField
          control={control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel required={isCreate}>Domain</FormLabel>
              <Select value={field.value ?? ''} onValueChange={(value) => value && field.onChange(value)}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a domain" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
    </div>
  )
}

export default TrustCenterControlFields
