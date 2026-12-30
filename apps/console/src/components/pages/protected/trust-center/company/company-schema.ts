import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { valueOrClear } from '../branding/helpers/branding-setting-input'
import { type TSettingFieldInputs, type TSettingSource } from '../shared/setting-section-page'
import { type TTrustCenterContact } from '../shared/setting-json-types'

const contactSchema = z.object({
  type: z.string().trim().min(1, 'Contact type is required'),
  name: z.string(),
  email: z.string().email('Invalid email format').or(z.literal('')),
})

export const companySchema = z.object({
  companyName: z.string(),
  companyDescription: z.string(),
  companyDomain: z.string(),
  securityContact: z.string().email('Invalid email format').or(z.literal('')),
  contacts: z.array(contactSchema),
  statusPageURL: z.string(),
  productURL: z.string(),
  secureConfigurationURL: z.string(),
  programmaticAccessURL: z.string(),
  apiAccessEnabled: z.boolean(),
})

export type CompanyFormValues = z.infer<typeof companySchema>

export type ContactFormValues = CompanyFormValues['contacts'][number]

export const EMPTY_CONTACT: ContactFormValues = { type: '', name: '', email: '' }

export const toCompanyFormValues = (source: TSettingSource): CompanyFormValues => {
  const contacts: TTrustCenterContact[] = source.contacts ?? []

  return {
    companyName: source.companyName ?? '',
    companyDescription: source.companyDescription ?? '',
    companyDomain: source.companyDomain ?? '',
    securityContact: source.securityContact ?? '',
    contacts: contacts.map((contact) => ({ type: contact.type, name: contact.name ?? '', email: contact.email ?? '' })),
    statusPageURL: source.statusPageURL ?? '',
    productURL: source.productURL ?? '',
    secureConfigurationURL: source.secureConfigurationURL ?? '',
    programmaticAccessURL: source.programmaticAccessURL ?? '',
    apiAccessEnabled: source.apiAccessEnabled ?? false,
  }
}

const toContactInput = ({ type, name, email }: ContactFormValues): TTrustCenterContact => ({
  type: type.trim(),
  ...(name.trim() ? { name: name.trim() } : {}),
  ...(email ? { email } : {}),
})

export const COMPANY_FIELD_INPUTS = {
  companyName: (value) => valueOrClear(value, (companyName) => ({ companyName }), { clearCompanyName: true }),
  companyDescription: (value) => valueOrClear(value, (companyDescription) => ({ companyDescription }), { clearCompanyDescription: true }),
  companyDomain: (value) => valueOrClear(value, (companyDomain) => ({ companyDomain }), { clearCompanyDomain: true }),
  securityContact: (value) => valueOrClear(value, (securityContact) => ({ securityContact }), { clearSecurityContact: true }),
  contacts: (contacts) => (contacts.length > 0 ? { contacts: contacts.map(toContactInput) } : { clearContacts: true }),
  statusPageURL: (value) => valueOrClear(value, (statusPageURL) => ({ statusPageURL }), { clearStatusPageURL: true }),
  productURL: (value) => valueOrClear(value, (productURL) => ({ productURL }), { clearProductURL: true }),
  secureConfigurationURL: (value) => valueOrClear(value, (secureConfigurationURL) => ({ secureConfigurationURL }), { clearSecureConfigurationURL: true }),
  programmaticAccessURL: (value) => valueOrClear(value, (programmaticAccessURL) => ({ programmaticAccessURL }), { clearProgrammaticAccessURL: true }),
  apiAccessEnabled: (apiAccessEnabled) => ({ apiAccessEnabled }),
} satisfies TSettingFieldInputs<CompanyFormValues>

export const useCompanyForm = () =>
  useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      companyName: '',
      companyDescription: '',
      companyDomain: '',
      securityContact: '',
      contacts: [],
      statusPageURL: '',
      productURL: '',
      secureConfigurationURL: '',
      programmaticAccessURL: '',
      apiAccessEnabled: false,
    },
  })
