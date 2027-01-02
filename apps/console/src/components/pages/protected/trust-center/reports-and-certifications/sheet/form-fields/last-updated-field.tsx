'use client'
import { Controller, useFormContext } from 'react-hook-form'
import { Label } from '@theopenlane/ui/label'
import { formatDateOnly } from '@/utils/date'
import { DateInput } from '../../../shared/date-input'

interface Props {
  isEditing: boolean
}

export const LastUpdatedField = ({ isEditing }: Props) => {
  const { control, watch } = useFormContext()

  return (
    <div className="flex flex-col gap-2">
      <Label>Last updated</Label>
      {isEditing ? (
        <>
          <Controller control={control} name="lastUpdated" render={({ field }) => <DateInput name={field.name} value={field.value ?? ''} onChange={field.onChange} />} />
          <p className="text-xs text-muted-foreground">Optional. The date the document itself was last revised.</p>
        </>
      ) : (
        <p className="text-base text-muted-foreground mt-1">{formatDateOnly(watch('lastUpdated'), '—')}</p>
      )}
    </div>
  )
}
