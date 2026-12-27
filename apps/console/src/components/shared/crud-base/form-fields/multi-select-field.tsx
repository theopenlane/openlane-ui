'use client'

import { useMemo, useRef } from 'react'
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@theopenlane/ui/form'
import { useFormContext } from 'react-hook-form'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { InfoIcon } from 'lucide-react'
import MultipleSelector, { type Option } from '@theopenlane/ui/multiple-selector'
import { Badge } from '@theopenlane/ui/badge'
import { type InternalEditingType } from '../generic-sheet'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'
import useClickOutsideWithPortal from '@/hooks/useClickOutsideWithPortal'
import useEscapeKey from '@/hooks/useEscapeKey'
import { cn } from '@theopenlane/ui/lib/utils'
import { fieldItemLayoutClassName, fieldMessageLayoutClassName, type TFieldLayout, fieldLabelLayoutClassName, fieldDisplayLayoutClassName } from './field-layout'
import { InlineEditDisplay } from './inline-edit-display'
import { type TPersistOptions, usePersistFormField } from '../persist-form-field'

interface MultiSelectFieldProps<TUpdateInput> {
  name: string
  label: string
  isEditing: boolean
  isEditAllowed: boolean
  isCreate?: boolean
  options: Option[]
  initialSelectedIds: string[]
  handleUpdate?: (input: TUpdateInput, options?: TPersistOptions) => Promise<void>
  buildUpdateInput: (selectedIds: string[], initialIds: string[]) => TUpdateInput
  internalEditing: string | null
  setInternalEditing: InternalEditingType
  tooltipContent?: string
  icon?: React.ReactNode
  layout?: TFieldLayout
  labelClassName?: string
}

export const MultiSelectField = <TUpdateInput,>({
  name,
  label,
  isEditing,
  isEditAllowed,
  isCreate = false,
  options,
  initialSelectedIds,
  handleUpdate,
  buildUpdateInput,
  internalEditing,
  setInternalEditing,
  tooltipContent,
  icon,
  layout = 'vertical',
  labelClassName,
}: MultiSelectFieldProps<TUpdateInput>) => {
  const { control, resetField, watch } = useFormContext()
  const persistFormField = usePersistFormField()
  const triggerRef = useRef<HTMLDivElement>(null)

  const isFieldEditing = internalEditing === name
  const shouldShowInput = isCreate || isEditing || isFieldEditing

  const watchedIds = watch(name) as string[] | undefined
  const selectedIds = useMemo(() => watchedIds ?? [], [watchedIds])
  const selectedOptions = useMemo(() => options.filter((o) => selectedIds.includes(o.value)), [options, selectedIds])
  const displayOptions = useMemo(() => options.filter((o) => initialSelectedIds.includes(o.value)), [options, initialSelectedIds])

  const saveIfChanged = async () => {
    if (!isEditing && !isCreate && handleUpdate) {
      const changed = selectedIds.length !== initialSelectedIds.length || selectedIds.some((id) => !initialSelectedIds.includes(id))
      if (changed) {
        await persistFormField(name, selectedIds, (options) => handleUpdate(buildUpdateInput(selectedIds, initialSelectedIds), options))
      }
    }
  }

  useClickOutsideWithPortal(
    () => {
      if (isFieldEditing) {
        saveIfChanged()
        if (!isEditing) {
          setInternalEditing(null)
        }
      }
    },
    { refs: { triggerRef }, enabled: isFieldEditing },
  )

  useEscapeKey(
    () => {
      resetField(name)
      setInternalEditing(null)
    },
    { enabled: isFieldEditing },
  )

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={fieldItemLayoutClassName(layout)}>
          <div className="flex items-center gap-2 shrink-0">
            {icon}
            <FormLabel className={cn(fieldLabelLayoutClassName(layout), labelClassName)}>{label}</FormLabel>
            {tooltipContent && <SystemTooltip icon={<InfoIcon size={14} className="mx-1 mt-1" />} content={tooltipContent} />}
          </div>
          {shouldShowInput ? (
            <FormControl>
              <div ref={triggerRef} className="w-full">
                <MultipleSelector
                  options={options}
                  hideClearAllButton
                  placeholder={`Select ${label.toLowerCase()}...`}
                  commandProps={{ className: 'w-full' }}
                  value={selectedOptions}
                  onChange={(selected) => field.onChange(selected.map((o) => o.value))}
                />
              </div>
            </FormControl>
          ) : (
            <InlineEditDisplay
              className={cn(
                'flex flex-wrap gap-1 text-sm py-2 rounded-md cursor-pointer hover:bg-accent px-1 w-full min-h-9',
                layout === 'horizontal' && 'justify-end narrow-rail:justify-start',
                fieldDisplayLayoutClassName(layout),
              )}
              onActivate={() => isEditAllowed && setInternalEditing(name)}
            >
              {displayOptions.length ? (
                displayOptions.map((o) => (
                  <Badge key={o.value} variant="outline" className="w-fit">
                    {o.label}
                  </Badge>
                ))
              ) : (
                <EmptyValue />
              )}
            </InlineEditDisplay>
          )}
          <FormMessage className={fieldMessageLayoutClassName(layout)} />
        </FormItem>
      )}
    />
  )
}
