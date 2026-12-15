import type { EmailTemplateWhereInput } from '@repo/codegen/src/schema'
import { isOneOf } from '@/utils/type-guards'

export enum EmailTemplateType {
  GENERAL = 'GENERAL',
  QUESTIONNAIRE = 'QUESTIONNAIRE',
}

export const isEmailTemplateType = isOneOf(Object.values(EmailTemplateType))

export const QUESTIONNAIRE_EMAIL_TEMPLATE_KEY = 'QuestionnaireAccessRequest'

export const emailTemplateTypeForKey = (key: string): EmailTemplateType => (key === QUESTIONNAIRE_EMAIL_TEMPLATE_KEY ? EmailTemplateType.QUESTIONNAIRE : EmailTemplateType.GENERAL)

export const catalogEntryForType = <T extends { key: string }>(entries: T[], type: EmailTemplateType): T | undefined => entries.find((entry) => emailTemplateTypeForKey(entry.key) === type)

type TSchemaNode = { $ref?: string; $defs?: Record<string, TSchemaNode>; properties?: Record<string, unknown> }

type TCatalogConfigSource = {
  configSchema?: object
  exampleValues?: Record<string, unknown> | null
  defaultValues?: Record<string, unknown> | null
}

// top-level property names of a schema, following a root $ref into $defs
const schemaPropertyNames = (schema?: TSchemaNode): string[] => {
  const root = schema?.$ref ? schema.$defs?.[schema.$ref.split('/').pop() ?? ''] : schema
  return Object.keys(root?.properties ?? {})
}

// starting form values for a new template: catalog demo values overlaid with organization defaults, limited to authorable schema fields
export const catalogInitialConfig = (entry: TCatalogConfigSource): Record<string, unknown> => {
  const authorable = new Set(schemaPropertyNames(entry.configSchema as TSchemaNode | undefined))
  const merged = { ...entry.exampleValues, ...entry.defaultValues }

  return Object.fromEntries(Object.entries(merged).filter(([key]) => authorable.has(key)))
}

export const emailTemplateTypesInCatalog = (entries: { key: string }[]): EmailTemplateType[] =>
  Object.values(EmailTemplateType).filter((type) => entries.some((entry) => emailTemplateTypeForKey(entry.key) === type))

export const emailTemplateTypeWhere = (type: EmailTemplateType): EmailTemplateWhereInput =>
  type === EmailTemplateType.QUESTIONNAIRE ? { key: QUESTIONNAIRE_EMAIL_TEMPLATE_KEY } : { keyNEQ: QUESTIONNAIRE_EMAIL_TEMPLATE_KEY }
