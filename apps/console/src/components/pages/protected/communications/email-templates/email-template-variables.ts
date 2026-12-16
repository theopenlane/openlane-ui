import type { EmailTemplateCatalogEntryNode } from '@/lib/graphql-hooks/email-template'
import { toHumanLabel } from '@/utils/strings'

export type TEmailTemplateVariable = EmailTemplateCatalogEntryNode['variables'][number]

type TEmailTemplateVariableGroup = { label: string; variables: TEmailTemplateVariable[] }

const RECIPIENT_VARIABLES = new Set(['email', 'recipients', 'firstName', 'lastName', 'unsubscribeToken', 'tags'])
const ORGANIZATION_VARIABLES = new Set(['companyName', 'corporation', 'supportemail', 'orgName'])

const GROUPS: Array<{ label: string; includes: (name: string) => boolean }> = [
  { label: 'Recipient', includes: (name) => RECIPIENT_VARIABLES.has(name) },
  { label: 'Organization', includes: (name) => ORGANIZATION_VARIABLES.has(name) },
  { label: 'Campaign', includes: (name) => name.startsWith('campaign') },
]

const VARIABLE_LABELS: Record<string, string> = {
  email: 'Email Address',
  supportemail: 'Support Email',
  orgName: 'Organization Name',
}

export const variableToken = (name: string): string => `{{ .${name} }}`

export const variableLabel = (name: string): string => VARIABLE_LABELS[name] ?? toHumanLabel(name)

export const groupVariables = (variables: TEmailTemplateVariable[]): TEmailTemplateVariableGroup[] => {
  const groupLabel = (name: string) => GROUPS.find((group) => group.includes(name))?.label ?? 'Other'
  return [...GROUPS.map((group) => group.label), 'Other']
    .map((label) => ({ label, variables: variables.filter((variable) => groupLabel(variable.name) === label) }))
    .filter((group) => group.variables.length > 0)
}
