'use client'

import React, { useCallback, useRef } from 'react'
import { ariaDescribedByIds } from '@rjsf/utils'
import type { RegistryWidgetsType, RJSFSchema, WidgetProps } from '@rjsf/utils'
import { Input } from '@theopenlane/ui/input'
import { Textarea } from '@theopenlane/ui/textarea'
import { cn } from '@theopenlane/ui/lib/utils'
import { ColorInput } from '@/components/shared/color-input/color-input'
import { emailFieldLabel } from './email-template-layout'
import { fieldLabelId, type TConfigFormContext } from './email-template-form-context'
import { EmailTemplateVariablePicker } from './email-template-variable-picker'

type TConfigWidgetProps = WidgetProps<Record<string, unknown>, RJSFSchema, TConfigFormContext>
type TTextElement = HTMLInputElement | HTMLTextAreaElement

const useTemplateTextField = ({ id, value, options, disabled, readonly, required, rawErrors, placeholder, registry, onChange, onBlur, onFocus }: TConfigWidgetProps) => {
  const elementRef = useRef<TTextElement | null>(null)
  const hasCaretRef = useRef(false)
  const pendingCaretRef = useRef<number | null>(null)

  const setElement = useCallback((element: TTextElement | null) => {
    elementRef.current = element
  }, [])

  const text = value === undefined || value === null ? '' : String(value)
  const variables = registry.formContext.variables ?? []
  const canInsertVariables = variables.length > 0 && options.insertVariables !== false && !disabled && !readonly

  const insertToken = (token: string) => {
    const element = hasCaretRef.current ? elementRef.current : null
    const start = element?.selectionStart ?? text.length
    const end = element?.selectionEnd ?? start
    pendingCaretRef.current = start + token.length
    onChange(`${text.slice(0, start)}${token}${text.slice(end)}`)
  }

  const restoreCaret = (event: Event) => {
    const caret = pendingCaretRef.current
    const element = elementRef.current
    if (caret === null || !element) return
    event.preventDefault()
    pendingCaretRef.current = null
    element.focus()
    element.setSelectionRange(caret, caret)
  }

  return {
    fieldProps: {
      id,
      name: id,
      ref: setElement,
      value: text,
      required,
      disabled: disabled || readonly,
      placeholder,
      'aria-invalid': !!rawErrors?.length,
      'aria-describedby': ariaDescribedByIds(id),
      onChange: (event: React.ChangeEvent<TTextElement>) => onChange(event.target.value === '' ? options.emptyValue : event.target.value),
      onBlur: (event: React.FocusEvent<TTextElement>) => onBlur(id, event.target.value),
      onFocus: (event: React.FocusEvent<TTextElement>) => {
        hasCaretRef.current = true
        onFocus(id, event.target.value)
      },
    },
    pickerProps: canInsertVariables ? { id: `${id}__variables`, fieldLabelId: fieldLabelId(id), variables, onSelect: insertToken, onCloseAutoFocus: restoreCaret } : null,
  }
}

const TextWidget: React.FC<TConfigWidgetProps> = (props) => {
  const { fieldProps, pickerProps } = useTemplateTextField(props)
  const isUrl = props.schema.format === 'uri'
  return (
    <div className="relative">
      <Input {...fieldProps} type={isUrl ? 'url' : 'text'} placeholder={fieldProps.placeholder || (isUrl ? 'https://' : undefined)} className={pickerProps ? 'pr-10' : 'pr-3'} />
      {pickerProps && <EmailTemplateVariablePicker {...pickerProps} className="top-1/2 -translate-y-1/2" />}
    </div>
  )
}

const TextareaWidget: React.FC<TConfigWidgetProps> = (props) => {
  const { fieldProps, pickerProps } = useTemplateTextField(props)
  return (
    <div className="relative">
      <Textarea {...fieldProps} className={cn('min-h-16', pickerProps && 'pr-10')} />
      {pickerProps && <EmailTemplateVariablePicker {...pickerProps} className="top-1.5" />}
    </div>
  )
}

const ColorWidget: React.FC<TConfigWidgetProps> = ({ name, label, value, disabled, readonly, options, onChange }) => (
  <ColorInput
    label={emailFieldLabel(name, label)}
    value={typeof value === 'string' ? value : undefined}
    emptyLabel="Theme default"
    disabled={disabled || readonly}
    onChange={(color) => onChange(color === '' ? options.emptyValue : color)}
  />
)

export const configFormWidgets: RegistryWidgetsType<Record<string, unknown>, RJSFSchema, TConfigFormContext> = { TextWidget, URLWidget: TextWidget, TextareaWidget, ColorWidget }
