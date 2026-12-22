'use client'

import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@theopenlane/ui/form'
import { type FieldValues, useFormContext } from 'react-hook-form'
import { type InternalEditingType } from '../generic-sheet'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'
import { formatDate } from '@/utils/date'
import { CalendarPopover } from '@theopenlane/ui/calendar-popover'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { InfoIcon } from 'lucide-react'
import { cn } from '@theopenlane/ui/lib/utils'
import { fieldItemLayoutClassName, fieldMessageLayoutClassName, type TFieldLayout, fieldLabelLayoutClassName, fieldDisplayLayoutClassName } from './field-layout'
import { InlineEditDisplay } from './inline-edit-display'

interface DateFieldProps<TUpdateInput> {
  name: string
  label: string
  isEditing: boolean
  isEditAllowed: boolean
  isCreate?: boolean
  data?: FieldValues | undefined
  internalEditing: string | null
  setInternalEditing: InternalEditingType
  handleUpdate?: (input: TUpdateInput) => Promise<void>
  className?: string
  tooltipContent?: string
  disableFuture?: boolean
  icon?: React.ReactNode
  layout?: TFieldLayout
  labelClassName?: string
  calendarButtonClassName?: string
  calendarInputClassName?: string
}

export const DateField = <TUpdateInput,>({
  name,
  label,
  isEditing,
  isEditAllowed,
  isCreate = false,
  data,
  internalEditing,
  setInternalEditing,
  handleUpdate,
  className,
  tooltipContent,
  disableFuture,
  icon,
  layout = 'vertical',
  labelClassName,
  calendarButtonClassName,
  calendarInputClassName,
}: DateFieldProps<TUpdateInput>) => {
  const { control } = useFormContext()

  const isFieldEditing = isCreate || isEditing || internalEditing === name
  const value = data?.[name] ?? ''

  const handleClick = () => {
    if (!isEditing && isEditAllowed) {
      setInternalEditing(name)
    }
  }

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={cn(className, fieldItemLayoutClassName(layout))}>
          <div className="flex items-center gap-2 shrink-0">
            {icon}
            <FormLabel className={cn(fieldLabelLayoutClassName(layout), labelClassName)}>{label}</FormLabel>
            {tooltipContent && <SystemTooltip icon={<InfoIcon size={14} className="mx-1 mt-1" />} content={tooltipContent} />}
          </div>
          {isFieldEditing ? (
            <FormControl>
              <CalendarPopover
                field={field}
                disableFuture={disableFuture}
                buttonClassName={calendarButtonClassName}
                inputClassName={calendarInputClassName}
                onChange={(date) => {
                  if (!isEditing && handleUpdate) {
                    handleUpdate({ [name]: date } as unknown as TUpdateInput)
                    setInternalEditing(null)
                  }
                }}
              />
            </FormControl>
          ) : (
            <InlineEditDisplay
              className={cn(
                'text-sm py-2 rounded-md px-1 w-full',
                isEditAllowed && 'cursor-pointer hover:bg-accent',
                layout === 'horizontal' && 'text-right narrow-rail:text-left',
                fieldDisplayLayoutClassName(layout),
              )}
              onActivate={isEditAllowed ? handleClick : undefined}
            >
              {value ? formatDate(value) : <EmptyValue />}
            </InlineEditDisplay>
          )}
          <FormMessage className={fieldMessageLayoutClassName(layout)} />
        </FormItem>
      )}
    />
  )
}
