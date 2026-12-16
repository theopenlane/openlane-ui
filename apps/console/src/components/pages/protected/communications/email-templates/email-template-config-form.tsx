'use client'

import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { arrayMove } from '@dnd-kit/sortable'
import Form from '@rjsf/core'
import type { IChangeEvent } from '@rjsf/core'
import type { ErrorTransformer, RJSFSchema, RJSFValidationError, UiSchema } from '@rjsf/utils'
import { customizeValidator } from '@rjsf/validator-ajv8'
import Ajv2020 from 'ajv/dist/2020'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import ScrollableTabsList from '@/components/shared/detail-tabs/scrollable-tabs-list'
import { formatList } from '@/utils/strings'
import type { TConfigData } from './email-template-defaults'
import type { TConfigFormContext } from './email-template-form-context'
import { configFormTemplates } from './email-template-form-templates'
import { emailTemplateSections } from './email-template-layout'
import type { TEmailTemplateVariable } from './email-template-variables'
import { configFormWidgets } from './email-template-widgets'

interface EmailTemplateConfigFormProps {
  schema: RJSFSchema
  uiSchema?: UiSchema
  formData: TConfigData
  onChange: (data: TConfigData) => void
  variables?: TEmailTemplateVariable[]
  defaultValues?: TConfigData | null
  readOnly?: boolean
  action?: React.ReactNode
}

const TEMPLATE_EXPRESSION = /\{\{[^}]*\}\}/g

const isTemplateAwareUri = (value: string) => URL.canParse(value.replace(TEMPLATE_EXPRESSION, 'x'))

const validator = customizeValidator<TConfigData, RJSFSchema, TConfigFormContext>({ AjvClass: Ajv2020, customFormats: { uri: isTemplateAwareUri } })

const isMissingValueError = ({ name, params }: RJSFValidationError) => name === 'required' || (name === 'type' && params?.type === 'string')

const errorMessage = (error: RJSFValidationError): string | undefined => {
  if (isMissingValueError(error)) return 'Required'
  if (error.name === 'format' && error.params?.format === 'uri') return 'Enter a full URL, such as https://example.com'
  return error.message
}

const transformErrors: ErrorTransformer<TConfigData, RJSFSchema, TConfigFormContext> = (errors) =>
  errors.filter((error) => error.name !== 'additionalProperties').map((error) => ({ ...error, message: errorMessage(error) }))

const rootField = (property = '') => property.replace(/^\./, '').split(/[.[]/)[0]

const useInvalidFields = (schema: RJSFSchema | undefined, formData: TConfigData): Set<string> =>
  useMemo(() => new Set(schema ? validator.validateFormData(formData, schema, undefined, transformErrors).errors.map((error) => rootField(error.property)) : []), [schema, formData])

export const useEmailTemplateSaveBlockedReason = (name: string, schema: RJSFSchema | undefined, formData: TConfigData): string | undefined => {
  const invalidFields = useInvalidFields(schema, formData)
  if (!name.trim()) return 'Enter a name for the template'
  if (!schema || invalidFields.size === 0) return undefined
  const invalidTabs = emailTemplateSections(schema)
    .filter((section) => section.fields.some((field) => invalidFields.has(field.name)))
    .map((section) => section.label)
  return invalidTabs.length > 0 ? `Fix the highlighted fields in ${formatList(invalidTabs)}` : 'Fix the highlighted fields'
}

const DEFAULT_UI_SCHEMA: UiSchema = {
  'ui:submitButtonOptions': { norender: true, submitText: '', props: {} },
  social: {
    items: {
      'ui:order': ['platform', 'url', 'iconURL', '*'],
      platform: { 'ui:options': { insertVariables: false } },
      url: { 'ui:options': { insertVariables: false } },
      iconURL: { 'ui:options': { insertVariables: false } },
    },
  },
}

const fallbackControlClassName = [
  '[&_input[type=checkbox]]:size-4 [&_input[type=checkbox]]:accent-primary',
  '[&_select]:h-10 [&_select]:w-full [&_select]:rounded-md [&_select]:border [&_select]:border-border [&_select]:bg-input [&_select]:px-3 [&_select]:text-sm',
].join(' ')

export const EmailTemplateConfigForm: React.FC<EmailTemplateConfigFormProps> = ({ schema, uiSchema, formData, onChange, variables, defaultValues, readOnly = false, action }) => {
  const [selectedSection, setSelectedSection] = useState<string>()
  const sections = useMemo(() => emailTemplateSections(schema), [schema])
  const activeSection = sections.find((section) => section.value === selectedSection) ?? sections[0]
  const invalidFields = useInvalidFields(schema, formData)

  const mergedUiSchema = useMemo<UiSchema>(() => ({ ...DEFAULT_UI_SCHEMA, ...uiSchema }), [uiSchema])

  const latestRef = useRef({ onChange, formData })
  useLayoutEffect(() => {
    latestRef.current = { onChange, formData }
  }, [onChange, formData])
  const onDataChange = useCallback((data: TConfigData) => latestRef.current.onChange(data), [])
  const onMoveItem = useCallback((field: string, from: number, to: number) => {
    const { formData: data, onChange: change } = latestRef.current
    const items = data[field]
    if (Array.isArray(items)) change({ ...data, [field]: arrayMove(items, from, to) })
  }, [])

  const formContext: TConfigFormContext = readOnly ? { activeSection } : { activeSection, variables, defaultValues: defaultValues ?? undefined, onDataChange, onMoveItem }

  if (!activeSection) return <p className="text-sm text-muted-foreground">This template has no fields to configure.</p>

  return (
    <Tabs variant="underline" value={activeSection.value} onValueChange={setSelectedSection}>
      <div className="@container">
        <div className="flex flex-col-reverse gap-2 @xl:flex-row @xl:items-center @xl:gap-3">
          <div className="min-w-0 flex-1">
            <ScrollableTabsList>
              <TabsList className="w-max p-0">
                {sections.map((section) => (
                  <TabsTrigger key={section.value} value={section.value}>
                    <span className="inline-flex items-center gap-1.5">
                      {section.label}
                      {section.fields.some((field) => invalidFields.has(field.name)) && (
                        <span className="size-1.5 rounded-full bg-destructive">
                          <span className="sr-only">(has errors)</span>
                        </span>
                      )}
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </ScrollableTabsList>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      </div>
      <TabsContent key="active" value={activeSection.value} className={`@container mt-4 ${fallbackControlClassName}`}>
        <Form<TConfigData, RJSFSchema, TConfigFormContext>
          schema={schema}
          uiSchema={mergedUiSchema}
          formData={formData}
          validator={validator}
          formContext={formContext}
          widgets={configFormWidgets}
          templates={configFormTemplates}
          transformErrors={transformErrors}
          readonly={readOnly}
          disabled={readOnly}
          liveValidate={!readOnly}
          showErrorList={false}
          noHtml5Validate
          onChange={(event: IChangeEvent<TConfigData, RJSFSchema, TConfigFormContext>) => onChange(event.formData ?? {})}
        />
      </TabsContent>
      {sections
        .filter((section) => section !== activeSection)
        .map((section) => (
          <TabsContent key={section.value} value={section.value} />
        ))}
    </Tabs>
  )
}
