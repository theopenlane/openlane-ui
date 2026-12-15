'use client'

import React from 'react'
import { useFormContext } from 'react-hook-form'
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@theopenlane/ui/form'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { InfoIcon } from 'lucide-react'
import { type ReviewFormData } from '../../../hooks/use-form-schema'
import PlateEditor from '@/components/shared/plate/plate-editor'
import { usePlateHydration } from '@/components/shared/plate/usePlateHydration'
import { type Value } from 'platejs'

type DescriptionFieldProps = {
  isEditing: boolean
  isCreate: boolean
  initialValue: string | Value | undefined | null
}

const DescriptionField: React.FC<DescriptionFieldProps> = ({ isEditing, isCreate, initialValue }) => {
  const { control, formState, resetField } = useFormContext<ReviewFormData>()
  const hydrate = usePlateHydration({ resetField })

  return isEditing || isCreate ? (
    <FormField
      control={control}
      name="details"
      render={({ field }) => (
        <FormItem className="w-full">
          <div className="flex items-center">
            <FormLabel>Description</FormLabel>
            <SystemTooltip icon={<InfoIcon size={14} className="mx-1 mt-1" />} content={<p>Describe what you checked, what you found, and any follow-up actions</p>} />
          </div>
          <FormControl>
            <PlateEditor
              onChange={field.onChange}
              onHydrate={hydrate(field.name)}
              initialValue={initialValue ?? ''}
              placeholder="Describe what you checked, what you found, and any follow-up actions..."
            />
          </FormControl>
          <FormMessage error={formState.errors.details} />
        </FormItem>
      )}
    />
  ) : (
    initialValue && (
      <div className="w-full">
        <p className="my-1 text-sm font-medium">Description</p>
        <div className="min-h-5 pb-4">
          <PlateEditor toolbarClassName="-mt-20" placeholder="No description set" key={JSON.stringify(initialValue)} initialValue={initialValue} readonly={true} variant="readonly" />
        </div>
      </div>
    )
  )
}

export default DescriptionField
