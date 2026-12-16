import type { TEmailTemplateSection } from './email-template-layout'
import type { TEmailTemplateVariable } from './email-template-variables'

export type TConfigFormContext = {
  activeSection?: TEmailTemplateSection
  variables?: TEmailTemplateVariable[]
  defaultValues?: Record<string, unknown>
  onDataChange?: (data: Record<string, unknown>) => void
  onMoveItem?: (field: string, from: number, to: number) => void
}

export const COLOR_FORMAT = 'color'

export const fieldLabelId = (id: string): string => `${id}__label`
