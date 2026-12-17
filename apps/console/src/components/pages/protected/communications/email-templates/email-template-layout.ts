import { findSchemaDefinition, type RJSFSchema } from '@rjsf/utils'
import { toHumanLabel } from '@/utils/strings'

type TFieldWidth = 'full' | 'half' | 'third'

type TFieldLayout = { name: string; width: TFieldWidth }

export type TEmailTemplateSection = { value: string; label: string; hint?: string; fields: TFieldLayout[] }

type TFieldCopy = { label?: string; hint?: string; itemLabel?: string }

const THEME_COLOR_HINT = 'Leave a color empty to use the theme default.'

const SECTIONS: TEmailTemplateSection[] = [
  {
    value: 'content',
    label: 'Content',
    fields: [
      { name: 'subject', width: 'full' },
      { name: 'preheader', width: 'full' },
      { name: 'title', width: 'full' },
      { name: 'intros', width: 'full' },
      { name: 'outros', width: 'full' },
    ],
  },
  {
    value: 'button',
    label: 'Button',
    hint: THEME_COLOR_HINT,
    fields: [
      { name: 'buttonText', width: 'half' },
      { name: 'buttonLink', width: 'half' },
      { name: 'buttonColor', width: 'half' },
      { name: 'buttonTextColor', width: 'half' },
    ],
  },
  {
    value: 'brand',
    label: 'Brand',
    fields: [
      { name: 'companyName', width: 'half' },
      { name: 'tagline', width: 'half' },
      { name: 'logoURL', width: 'full' },
      { name: 'headerLogoURL', width: 'full' },
    ],
  },
  {
    value: 'colors',
    label: 'Colors',
    hint: THEME_COLOR_HINT,
    fields: [
      { name: 'primaryColor', width: 'third' },
      { name: 'textColor', width: 'third' },
      { name: 'bodyBackgroundColor', width: 'third' },
      { name: 'cardBackgroundColor', width: 'third' },
      { name: 'heroBackgroundColor', width: 'third' },
      { name: 'footerTextColor', width: 'third' },
    ],
  },
  {
    value: 'social',
    label: 'Social',
    hint: 'Icons shown in the footer. Drag to reorder.',
    fields: [{ name: 'social', width: 'full' }],
  },
  {
    value: 'footer',
    label: 'Footer',
    fields: [
      { name: 'corporation', width: 'half' },
      { name: 'copyright', width: 'half' },
      { name: 'companyAddress', width: 'full' },
      { name: 'privacyURL', width: 'third' },
      { name: 'termsURL', width: 'third' },
      { name: 'unsubscribeURL', width: 'third' },
    ],
  },
]

const FIELD_COPY: Record<string, TFieldCopy> = {
  preheader: { label: 'Inbox Preview Text' },
  title: { label: 'Headline' },
  intros: { label: 'Intro Paragraphs', hint: 'Shown above the button.', itemLabel: 'paragraph' },
  outros: { label: 'Closing Paragraphs', hint: 'Shown below the button, in smaller text.', itemLabel: 'paragraph' },
  logoURL: { hint: 'Shown at the top of the email card.' },
  headerLogoURL: { hint: 'Shown in the header bar above the card.' },
  primaryColor: { label: 'Headline' },
  textColor: { label: 'Body Text' },
  bodyBackgroundColor: { label: 'Page Background' },
  cardBackgroundColor: { label: 'Card Background' },
  heroBackgroundColor: { label: 'Hero Background' },
  footerTextColor: { label: 'Footer Text' },
  social: { label: 'Social Links', itemLabel: 'link' },
  url: { label: 'Link' },
  corporation: { label: 'Legal Name' },
  copyright: { label: 'Copyright Line' },
  privacyURL: { label: 'Privacy Policy URL' },
}

const KNOWN_FIELDS = new Set(SECTIONS.flatMap((section) => section.fields.map((field) => field.name)))

export const configSchemaProperties = (schema: RJSFSchema): NonNullable<RJSFSchema['properties']> => (schema.$ref ? findSchemaDefinition(schema.$ref, schema) : schema).properties ?? {}

export const emailTemplateSections = (schema: RJSFSchema): TEmailTemplateSection[] => {
  const names = Object.keys(configSchemaProperties(schema))
  const present = new Set(names)
  const other: TEmailTemplateSection = {
    value: 'other',
    label: 'Other',
    fields: names.filter((name) => !KNOWN_FIELDS.has(name)).map((name) => ({ name, width: 'full' })),
  }
  return [...SECTIONS.map((section) => ({ ...section, fields: section.fields.filter((field) => present.has(field.name)) })), other].filter((section) => section.fields.length > 0)
}

export const emailFieldLabel = (name: string, schemaTitle?: string): string => (schemaTitle && schemaTitle !== name ? schemaTitle : (FIELD_COPY[name]?.label ?? toHumanLabel(name)))

export const emailFieldHint = (name: string, schemaDescription?: string): string | undefined => {
  if (FIELD_COPY[name]?.hint) return FIELD_COPY[name].hint
  return KNOWN_FIELDS.has(name) ? undefined : schemaDescription
}

export const emailFieldItemLabel = (name: string): string => FIELD_COPY[name]?.itemLabel ?? 'item'
