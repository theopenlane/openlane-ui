import type { EmailTemplateCatalogEntryNode } from '@/lib/graphql-hooks/email-template'
import { isEmptyInputValue } from '@/hooks/useDirtyInput'
import { isDeepEqual } from '@/utils/input-diff'
import { configSchemaProperties } from './email-template-layout'

export type TConfigData = Record<string, unknown>

export const catalogInitialConfig = ({ configSchema, exampleValues, defaultValues }: Pick<EmailTemplateCatalogEntryNode, 'configSchema' | 'exampleValues' | 'defaultValues'>): TConfigData => {
  const properties = configSchemaProperties(configSchema)
  return Object.fromEntries(Object.entries({ ...exampleValues, ...defaultValues }).filter(([field]) => Object.hasOwn(properties, field)))
}

const comparable = (value: unknown) => (isEmptyInputValue(value) ? undefined : value)

export const isFieldAtDefault = (data: TConfigData, defaults: TConfigData, field: string): boolean => isDeepEqual(comparable(data[field]), comparable(defaults[field]))

export const resetFieldsToDefault = (data: TConfigData, defaults: TConfigData, fields: string[]): TConfigData => {
  const next = { ...data }
  fields.forEach((field) => {
    if (isEmptyInputValue(defaults[field])) {
      delete next[field]
    } else {
      next[field] = structuredClone(defaults[field])
    }
  })
  return next
}
