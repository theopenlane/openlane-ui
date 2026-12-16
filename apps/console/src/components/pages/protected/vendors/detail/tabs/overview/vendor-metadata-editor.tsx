'use client'

import React, { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useFieldArray, useFormContext, useWatch, type ControllerRenderProps } from 'react-hook-form'
import { Button } from '@theopenlane/ui/button'
import { FormControl, FormField, FormItem, FormMessage } from '@theopenlane/ui/form'
import { Input } from '@theopenlane/ui/input'
import { Switch } from '@theopenlane/ui/switch'
import { isEmptyJsonValue, JsonValue } from '@/components/shared/json-fields/json-fields'
import { SuggestInput } from '@/components/shared/suggest-input/suggest-input'
import { useVendorMetadataKeys } from '@/lib/graphql-hooks/entity'
import { type EditVendorFormData, type TVendorMetadataEntry } from '../../../hooks/use-form-schema'
import { unusedVendorMetadataKeys, vendorMetadataKeyError } from './vendor-metadata'

type TValueField = ControllerRenderProps<EditVendorFormData, `vendorMetadata.${number}.value`>

const MetadataValueEditor: React.FC<{ kind: TVendorMetadataEntry['kind']; field: TValueField; label: string }> = ({ kind, field, label }) => {
  switch (kind) {
    case 'boolean':
      return (
        <div className="flex h-9 items-center">
          <Switch checked={field.value === true} onCheckedChange={field.onChange} aria-label={label} />
        </div>
      )
    case 'number':
      return (
        <Input
          type="number"
          aria-label={label}
          value={typeof field.value === 'number' ? field.value : ''}
          onChange={(event) => field.onChange(Number.isFinite(event.target.valueAsNumber) ? event.target.valueAsNumber : null)}
        />
      )
    case 'json':
      return <div className="flex min-h-9 items-center">{isEmptyJsonValue(field.value) ? <span className="text-sm text-muted-foreground italic">Empty</span> : <JsonValue value={field.value} />}</div>
    default:
      return <Input aria-label={label} value={typeof field.value === 'string' ? field.value : ''} onChange={field.onChange} placeholder="Value" />
  }
}

export const AdditionalInfoHeading: React.FC = () => <h4 className="text-xs tracking-wide text-muted-foreground uppercase">Additional Info</h4>

export const VendorMetadataEditor: React.FC = () => {
  const { control, getValues } = useFormContext<EditVendorFormData>()
  const { fields, append, remove } = useFieldArray({ control, name: 'vendorMetadata' })
  const entries = useWatch({ control, name: 'vendorMetadata' }) ?? []
  const [hasFocusedKey, setHasFocusedKey] = useState(false)
  const metadataKeys = useVendorMetadataKeys({ enabled: hasFocusedKey })
  const keySuggestions = unusedVendorMetadataKeys(metadataKeys, entries)
  const keyFieldNames = fields.map((_, index) => `vendorMetadata.${index}.key` as const)

  return (
    <div className="@container space-y-3">
      <AdditionalInfoHeading />
      {fields.length === 0 && <p className="text-sm text-muted-foreground">No additional info yet.</p>}
      {fields.map((entry, index) => (
        <div key={entry.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 @md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
          <FormField
            control={control}
            name={`vendorMetadata.${index}.key`}
            rules={{ validate: () => vendorMetadataKeyError(getValues('vendorMetadata') ?? [], index) ?? true, deps: keyFieldNames }}
            render={({ field }) => (
              <FormItem className="col-start-1 row-start-1">
                <FormControl>
                  <SuggestInput
                    ref={field.ref}
                    name={field.name}
                    value={field.value ?? ''}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    onFocus={() => setHasFocusedKey(true)}
                    suggestions={keySuggestions}
                    suggestionsLabel="Keys used by your vendors"
                    aria-label={`Additional info ${index + 1} key`}
                    placeholder="Key"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name={`vendorMetadata.${index}.value`}
            render={({ field }) => (
              <div className="col-span-2 col-start-1 row-start-2 min-w-0 @md:col-span-1 @md:col-start-2 @md:row-start-1">
                <MetadataValueEditor kind={entry.kind} field={field} label={`Additional info ${index + 1} value`} />
              </div>
            )}
          />
          <Button
            type="button"
            variant="icon"
            size="icon-sm"
            className="col-start-2 row-start-1 @md:col-start-3"
            icon={<Trash2 />}
            descriptiveTooltipText={`Remove additional info ${index + 1}`}
            onClick={() => remove(index)}
          />
        </div>
      ))}
      <Button type="button" variant="secondary" icon={<Plus />} iconPosition="left" onClick={() => append({ key: '', kind: 'text', value: '' })}>
        Add field
      </Button>
    </div>
  )
}
