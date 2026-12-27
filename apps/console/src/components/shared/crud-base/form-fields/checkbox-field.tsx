'use client'

import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@theopenlane/ui/form'
import { Checkbox } from '@theopenlane/ui/checkbox'
import { cn } from '@theopenlane/ui/lib/utils'
import { type FieldValues, useFormContext } from 'react-hook-form'
import { type InternalEditingType } from '../generic-sheet'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { InfoIcon } from 'lucide-react'
import { fieldItemLayoutClassName, fieldLabelLayoutClassName, fieldMessageLayoutClassName, type TFieldLayout } from './field-layout'

interface CheckboxFieldProps<TUpdateInput = Record<string, unknown>> {
  name: string
  label: string
  isEditing: boolean
  isEditAllowed: boolean
  isCreate?: boolean
  data?: FieldValues | undefined
  handleUpdate?: (input: TUpdateInput) => Promise<void>
  internalEditing: string | null
  setInternalEditing: InternalEditingType
  className?: string
  tooltipContent?: string
  icon?: React.ReactNode
  layout?: TFieldLayout
}

export const CheckboxField = <TUpdateInput,>({
  name,
  label,
  isEditAllowed,
  isCreate = false,
  isEditing,
  handleUpdate,
  internalEditing: _internalEditing,
  setInternalEditing: _setInternalEditing,
  className,
  tooltipContent,
  icon,
  layout = 'vertical',
}: CheckboxFieldProps<TUpdateInput>) => {
  const { control } = useFormContext()
  const disabled = !isEditAllowed && !isCreate

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const checkbox = (
          <FormControl>
            <Checkbox
              id={name}
              name={name}
              checked={!!field.value}
              disabled={disabled}
              className="items-center"
              onCheckedChange={async (checked) => {
                field.onChange(checked)
                if (!isCreate && !isEditing && handleUpdate) {
                  await Promise.resolve(handleUpdate({ [name]: checked } as TUpdateInput))
                }
              }}
            />
          </FormControl>
        )
        const tooltip = tooltipContent && <SystemTooltip icon={<InfoIcon size={14} className="mx-1" />} content={tooltipContent} />

        if (layout === 'property-row') {
          return (
            <FormItem className={cn(fieldItemLayoutClassName(layout), className)}>
              <div className="flex shrink-0 items-center gap-2">
                {icon}
                <FormLabel htmlFor={disabled ? undefined : name} className={cn(fieldLabelLayoutClassName(layout), disabled && 'cursor-not-allowed opacity-70')}>
                  {label}
                </FormLabel>
                {tooltip}
              </div>
              <div className="flex min-h-7 items-center">{checkbox}</div>
              <FormMessage className={fieldMessageLayoutClassName(layout)} />
            </FormItem>
          )
        }

        return (
          <FormItem className={cn('space-y-0', className)}>
            <div className="flex items-center space-x-2">
              {checkbox}
              <FormLabel
                htmlFor={disabled ? undefined : name}
                className={cn('text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center', disabled && 'cursor-not-allowed opacity-70')}
              >
                <span className="flex items-center gap-1">
                  {label}
                  {tooltip}
                </span>
              </FormLabel>
            </div>
            <FormMessage />
          </FormItem>
        )
      }}
    />
  )
}
