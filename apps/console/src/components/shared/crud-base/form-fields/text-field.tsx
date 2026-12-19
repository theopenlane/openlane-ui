'use client'

import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@theopenlane/ui/form'
import { Input } from '@theopenlane/ui/input'
import { Textarea } from '@theopenlane/ui/textarea'
import { type ControllerRenderProps, type FieldValues, useFormContext } from 'react-hook-form'
import { type InternalEditingType } from '../generic-sheet'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'
import { formatDate } from '@/utils/date'
import { findCurrency, formatCurrencyWithSymbol, INVALID_CURRENCY_SYMBOL, invalidCurrencyMessage } from '@/utils/currency'
import { toDecimalInputValue, toIntegerInputValue } from '@/utils/numeric-input'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { InfoIcon } from 'lucide-react'
import { ExternalLinkValue } from '@/components/shared/external-link/external-link-value'
import { cn } from '@theopenlane/ui/lib/utils'
import { fieldItemLayoutClassName, fieldMessageLayoutClassName, type TFieldLayout, fieldLabelLayoutClassName, fieldDisplayLayoutClassName } from './field-layout'
import { useRef } from 'react'
import { usePersistFormField, type TPersistOptions } from '../persist-form-field'
import { InlineEditDisplay, InlineEditDisplayWithActions } from './inline-edit-display'

const NUMERIC_INPUTS: Partial<Record<string, { inputMode: 'decimal' | 'numeric'; sanitize: (raw: string) => string }>> = {
  currency: { inputMode: 'decimal', sanitize: toDecimalInputValue },
  integer: { inputMode: 'numeric', sanitize: toIntegerInputValue },
}

interface TextFieldProps<TUpdateInput> {
  name: string
  label: string
  isEditing: boolean
  isEditAllowed: boolean
  isCreate?: boolean
  data?: FieldValues | undefined
  placeholder?: string
  type?: string | 'text' | 'date' | 'currency' | 'link' | 'number' | 'integer'
  prefix?: string
  currency?: string | null
  leadingAdornment?: React.ReactNode
  internalEditing: string | null
  setInternalEditing: InternalEditingType
  initialValue?: string
  handleUpdate?: (input: TUpdateInput, options?: TPersistOptions) => Promise<void>
  className?: string
  error?: string
  tooltipContent?: string
  icon?: React.ReactNode
  layout?: TFieldLayout
  labelClassName?: string
  multiline?: boolean
  displaySuffix?: React.ReactNode
  displaySuffixAlign?: 'start' | 'end'
  formatDisplayValue?: (value: string) => React.ReactNode
  required?: boolean
  renderEditor?: (props: { field: ControllerRenderProps<FieldValues, string>; onBlur: () => void; autoFocus: boolean }) => React.ReactNode
}

export const TextField = <TUpdateInput,>({
  name,
  label,
  isEditing,
  isEditAllowed,
  isCreate = false,
  data,
  placeholder,
  type = 'text',
  prefix,
  currency,
  leadingAdornment,
  internalEditing,
  setInternalEditing,
  initialValue,
  handleUpdate,
  className,
  error,
  tooltipContent,
  icon,
  layout = 'vertical',
  labelClassName,
  multiline = false,
  displaySuffix,
  displaySuffixAlign = 'end',
  formatDisplayValue,
  required = false,
  renderEditor,
}: TextFieldProps<TUpdateInput>) => {
  const { control, getValues } = useFormContext()
  const persistField = usePersistFormField()

  const isFieldEditing = isCreate || isEditing || internalEditing === name
  const value = data?.[name] ?? initialValue ?? ''

  const handleBlur = async () => {
    if (isEditing) return

    const newValue = getValues(name)
    const oldValue = data?.[name] ?? initialValue ?? ''

    if (newValue === oldValue) {
      setInternalEditing(null)
      return
    }

    setInternalEditing(null)

    if (handleUpdate) {
      await persistField(name, newValue, (options) => handleUpdate({ [name]: newValue } as unknown as TUpdateInput, options))
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      ;(e.target as HTMLInputElement).blur()
    }
  }

  const handleTextareaBlur = async () => {
    if (isEditing) return

    const newValue = getValues(name)
    const oldValue = data?.[name] ?? initialValue ?? ''

    if (!newValue || newValue === oldValue) {
      setInternalEditing(null)
      return
    }

    setInternalEditing(null)

    if (handleUpdate) {
      await persistField(name, newValue, (options) => handleUpdate({ [name]: newValue } as unknown as TUpdateInput, options))
    }
  }

  const handleClick = () => {
    if (!isEditing && isEditAllowed) {
      setInternalEditing(name)
    }
  }

  const resolvedPrefix = type === 'currency' ? (findCurrency(currency)?.symbol ?? INVALID_CURRENCY_SYMBOL) : prefix
  const resolvedPlaceholder = type === 'link' ? (placeholder ?? 'https://example.com') : placeholder
  const numericInput = NUMERIC_INPUTS[type]
  const inputType = type === 'link' || numericInput ? 'text' : type

  const popoverRef = useRef<HTMLDivElement>(null)

  const displayClassName = cn(
    'text-sm py-2 rounded-md px-1 w-full min-w-0 wrap-break-word',
    isEditAllowed ? 'cursor-pointer hover:bg-accent' : 'cursor-not-allowed',
    layout === 'horizontal' && 'text-right narrow-rail:text-left',
    fieldDisplayLayoutClassName(layout),
    multiline && 'whitespace-pre-wrap',
  )

  const notSet = <EmptyValue />

  const renderDisplayValue = () => {
    if (type === 'date') {
      return value ? formatDate(value) : notSet
    }

    if (type === 'currency') {
      if (!value) return notSet
      const formatted = formatCurrencyWithSymbol(value, currency)
      if (findCurrency(currency)) return formatted
      return <SystemTooltip icon={<span className="text-warning-text">{formatted}</span>} content={invalidCurrencyMessage(currency)} portal />
    }

    if (type === 'link') {
      return <ExternalLinkValue value={value} fallback={notSet} />
    }

    if (!value) {
      return notSet
    }

    if (typeof value === 'string' && formatDisplayValue) {
      return formatDisplayValue(value)
    }

    return value
  }

  const showLeadingAdornment = !!leadingAdornment && isFieldEditing
  const focusWithinGroupRef = useRef(false)

  const handleGroupFocus = () => {
    focusWithinGroupRef.current = true
  }

  const handleGroupBlur = () => {
    focusWithinGroupRef.current = false
    setTimeout(() => {
      if (!focusWithinGroupRef.current) void handleBlur()
    }, 0)
  }

  const withLeadingAdornment = (content: React.ReactNode) =>
    showLeadingAdornment ? (
      <div className="flex w-full min-w-0 items-center gap-1" onFocus={handleGroupFocus} onBlur={handleGroupBlur}>
        {leadingAdornment}
        <div className="min-w-0 flex-1">{content}</div>
      </div>
    ) : (
      content
    )

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={cn(className, fieldItemLayoutClassName(layout))}>
          <div className="flex items-center gap-2 shrink-0">
            {icon}
            <FormLabel required={required && isEditAllowed} className={cn(fieldLabelLayoutClassName(layout), labelClassName)}>
              {label}
            </FormLabel>
            {tooltipContent && <SystemTooltip icon={<InfoIcon size={14} className="mx-1 mt-1" />} content={tooltipContent} />}
          </div>
          {withLeadingAdornment(
            isFieldEditing ? (
              <FormControl>
                {renderEditor ? (
                  renderEditor({ field, onBlur: handleBlur, autoFocus: internalEditing === name })
                ) : type === 'number' ? (
                  <div ref={popoverRef} className="w-full flex items-center gap-4 p-2">
                    <input
                      type="range"
                      min={0}
                      max={20}
                      value={typeof field.value === 'number' ? field.value : 0}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                      aria-label={label}
                      onBlur={handleBlur}
                      className="w-full h-6 py-2 bg-clip-content bg-input-slider rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="text-sm w-8 text-right gap-4">{typeof field.value === 'number' ? field.value : 0}</span>
                  </div>
                ) : multiline ? (
                  <Textarea {...field} value={field.value ?? ''} placeholder={placeholder} onBlur={handleTextareaBlur} autoFocus={internalEditing === name} rows={4} />
                ) : (
                  <Input
                    className="w-full"
                    {...field}
                    value={field.value ?? ''}
                    type={inputType}
                    {...(numericInput && { inputMode: numericInput.inputMode, onChange: (event: React.ChangeEvent<HTMLInputElement>) => field.onChange(numericInput.sanitize(event.target.value)) })}
                    prefix={showLeadingAdornment ? undefined : resolvedPrefix}
                    placeholder={resolvedPlaceholder}
                    onBlur={showLeadingAdornment ? field.onBlur : handleBlur}
                    onKeyDown={handleKeyDown}
                    autoFocus={internalEditing === name}
                    aria-required={required || undefined}
                  />
                )}
              </FormControl>
            ) : type !== 'number' && displaySuffix ? (
              <InlineEditDisplayWithActions
                className={cn(displayClassName, displaySuffixAlign === 'start' && 'justify-start')}
                valueClassName={cn(layout === 'horizontal' && 'text-right narrow-rail:text-left')}
                onActivate={isEditAllowed ? handleClick : undefined}
                actions={displaySuffix}
              >
                {renderDisplayValue()}
              </InlineEditDisplayWithActions>
            ) : (
              <InlineEditDisplay className={displayClassName} onActivate={isEditAllowed ? handleClick : undefined}>
                {type === 'number' ? (
                  <div ref={popoverRef} className="w-full flex items-center gap-4">
                    <input
                      type="range"
                      min={0}
                      max={20}
                      value={typeof field.value === 'number' ? field.value : Number(field.value) || 0}
                      readOnly
                      inert
                      className="w-full h-6 py-2 bg-clip-content bg-input-slider rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="text-sm w-8 text-right gap-4">{typeof field.value === 'number' ? field.value : 0}</span>
                  </div>
                ) : (
                  renderDisplayValue()
                )}
              </InlineEditDisplay>
            ),
          )}
          <FormMessage className={fieldMessageLayoutClassName(layout)}>{error}</FormMessage>
        </FormItem>
      )}
    />
  )
}
