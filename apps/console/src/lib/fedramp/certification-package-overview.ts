import { TRUST_CENTER_FEDRAMP_DATA_DOCS_URL } from '@/constants/docs'
import {
  BUSINESS_CATEGORY_OPTIONS,
  CERTIFICATION_CLASS_OPTIONS,
  CERTIFICATION_PATH_OPTIONS,
  CERTIFICATION_TYPE_OPTIONS,
  DEPLOYMENT_MODEL_OPTIONS,
  optionLabel,
  SERVICE_MODEL_OPTIONS,
} from '@/components/pages/protected/trust-center/shared/service-options'
import { type TTrustCenterServiceOverview } from '@/components/pages/protected/trust-center/shared/setting-json-types'
import { createGuidance, type TGuidanceMapping } from './guidance'
// FedRAMP Certification Package Overview schema 0.5.0 and the common definitions it references,
// vendored unmodified from https://github.com/FedRAMP/schemas (release 2026-06-24)
import overviewSchema from './schemas/fedramp-certification-package-overview-schema-2026-06-24.json'
import commonSchema from './schemas/fedramp-common-definitions-schema-2026-06-24.json'

export type TOverviewSource = {
  companyName?: string | null
  companyDomain?: string | null
  productURL?: string | null
  securityContact?: string | null
  contacts?: { type: string; name?: string; email?: string }[] | null
  secureConfigurationURL?: string | null
  programmaticAccessURL?: string | null
  serviceOverview?: TTrustCenterServiceOverview | null
  serviceModel?: string | null
  deploymentModel?: string | null
  businessCategory?: string | null
  certificationType?: string | null
  certificationPath?: string | null
  certificationClass?: string | null
  services?: { name: string; description?: string; dateAvailable?: string }[] | null
  logoFile?: { id: string } | null
  logoRemoteURL?: string | null
}

const COMPANY = { page: 'Company', href: '/trust-center/company' }
const SERVICES = { page: 'Services', href: '/trust-center/services' }
const BRANDING = { page: 'Branding', href: '/trust-center/branding' }

const SERVICE_IDENTIFICATION_DOCS = `${TRUST_CENTER_FEDRAMP_DATA_DOCS_URL}#service-identification`
const SERVICE_PROPERTIES_DOCS = `${TRUST_CENTER_FEDRAMP_DATA_DOCS_URL}#service-properties`
const ASSESSOR_DOCS = `${TRUST_CENTER_FEDRAMP_DATA_DOCS_URL}#assessor-and-advisors`

const text = (value?: string | null) => value?.trim() || undefined

const externalUrl = (value?: string | null) => {
  const address = text(value)
  if (!address) return undefined

  return /^https?:\/\//i.test(address) ? address : `https://${address}`
}

const dateOnly = (value?: string | null) => {
  const parsed = new Date(value || NaN)

  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString().slice(0, 'YYYY-MM-DD'.length)
}

const repository = (value: string | null | undefined, repositoryType: string, repositoryDescription: string) => {
  const url = externalUrl(value)

  return url ? { repositoryType: [repositoryType], url, repositoryDescription, authenticationRequired: false } : undefined
}

const contactInformation = ({ contacts, securityContact }: TOverviewSource) => {
  const listed = (contacts ?? []).map((contact) => ({ contactType: text(contact.type), contactName: text(contact.name), contactEmail: text(contact.email) }))
  const security = text(securityContact)

  return security && !listed.some((contact) => contact.contactType === 'Security') ? [...listed, { contactType: 'Security', contactEmail: security }] : listed
}

// Each row names the form field that fills one part of the document the trust center publishes,
// following buildOverview in the trust center
export const OVERVIEW_MAPPINGS: TGuidanceMapping<TOverviewSource>[] = [
  { field: 'companyName', path: '/serviceIdentification/providerName', label: 'Company name', ...COMPANY, docs: SERVICE_IDENTIFICATION_DOCS, value: (source) => text(source.companyName) },
  {
    field: 'productURL',
    path: '/serviceIdentification/website',
    label: 'Website',
    ...COMPANY,
    docs: SERVICE_IDENTIFICATION_DOCS,
    value: (source) => externalUrl(source.productURL) ?? externalUrl(source.companyDomain),
    missing: 'FedRAMP requires a website. Add a product website URL or a company domain.',
  },
  {
    field: 'logo',
    path: '/serviceIdentification/logo',
    label: 'Logo',
    ...BRANDING,
    docs: SERVICE_IDENTIFICATION_DOCS,
    // an uploaded logo is served by the trust center from an address the schema accepts
    value: (source) => (source.logoFile ? `https://trust-center.invalid/api/logo/${source.logoFile.id}.png` : text(source.logoRemoteURL)),
    missing: 'FedRAMP requires a logo. Upload one or set a logo URL.',
    invalid: 'The logo URL must point to a PNG, JPEG, GIF, SVG, WebP, ICO, BMP, or TIFF file.',
  },
  {
    field: 'contacts',
    path: '/contactInformation',
    label: 'Contacts',
    ...COMPANY,
    docs: `${TRUST_CENTER_FEDRAMP_DATA_DOCS_URL}#contacts`,
    value: contactInformation,
    items: {
      contactType: { field: 'type', label: 'Contact type' },
      contactName: { field: 'name', label: 'Contact name' },
      contactEmail: { field: 'email', label: 'Contact email' },
    },
  },
  {
    field: 'secureConfigurationURL',
    path: '/serviceProperties/secureConfigurationGuidance',
    label: 'Secure configuration guidance URL',
    ...COMPANY,
    docs: SERVICE_PROPERTIES_DOCS,
    value: (source) => repository(source.secureConfigurationURL, 'Secure Configuration Guidance', 'Guidance for configuring the service securely'),
  },
  {
    field: 'programmaticAccessURL',
    path: '/serviceProperties/trustCenter',
    label: 'Trust center programmatic access URL',
    ...COMPANY,
    docs: SERVICE_PROPERTIES_DOCS,
    value: (source) => repository(source.programmaticAccessURL, 'Trust Center', 'Programmatic access to the trust center'),
  },
  { field: 'overview.name', path: '/serviceIdentification/serviceName', label: 'Service name', ...SERVICES, docs: SERVICE_IDENTIFICATION_DOCS, value: (source) => text(source.serviceOverview?.name) },
  {
    field: 'overview.acronym',
    path: '/serviceIdentification/serviceAcronym',
    label: 'Acronym',
    ...SERVICES,
    docs: SERVICE_IDENTIFICATION_DOCS,
    value: (source) => text(source.serviceOverview?.acronym),
  },
  {
    field: 'overview.description',
    path: '/serviceIdentification/serviceDescription',
    label: 'Service description',
    ...SERVICES,
    docs: SERVICE_IDENTIFICATION_DOCS,
    value: (source) => text(source.serviceOverview?.description),
  },
  {
    field: 'overview.fedrampPackageId',
    path: '/serviceIdentification/fedRampPackageId',
    label: 'FedRAMP package ID',
    ...SERVICES,
    docs: SERVICE_IDENTIFICATION_DOCS,
    value: (source) => text(source.serviceOverview?.fedrampPackageId),
  },
  {
    field: 'overview.ueiNumber',
    path: '/serviceIdentification/ueiNumber',
    label: 'UEI number',
    ...SERVICES,
    docs: SERVICE_IDENTIFICATION_DOCS,
    value: (source) => text(source.serviceOverview?.ueiNumber),
  },
  {
    field: 'certificationType',
    path: '/serviceIdentification/certificationType',
    label: 'Certification type',
    ...SERVICES,
    docs: SERVICE_IDENTIFICATION_DOCS,
    value: (source) => text(optionLabel(CERTIFICATION_TYPE_OPTIONS, source.certificationType)),
  },
  {
    field: 'certificationPath',
    path: '/serviceIdentification/certificationPath',
    label: 'Certification path',
    ...SERVICES,
    docs: SERVICE_IDENTIFICATION_DOCS,
    value: (source) => text(optionLabel(CERTIFICATION_PATH_OPTIONS, source.certificationPath)),
  },
  {
    field: 'certificationClass',
    path: '/serviceIdentification/certificationClass',
    label: 'Certification class',
    ...SERVICES,
    docs: SERVICE_IDENTIFICATION_DOCS,
    value: (source) => text(optionLabel(CERTIFICATION_CLASS_OPTIONS, source.certificationClass)),
  },
  {
    field: 'serviceModel',
    path: '/serviceProperties/serviceType',
    label: 'Service model',
    ...SERVICES,
    docs: SERVICE_PROPERTIES_DOCS,
    value: (source) => {
      const serviceType = text(optionLabel(SERVICE_MODEL_OPTIONS, source.serviceModel))
      return serviceType ? [serviceType] : undefined
    },
  },
  {
    field: 'deploymentModel',
    path: '/serviceProperties/deploymentModel',
    label: 'Deployment model',
    ...SERVICES,
    docs: SERVICE_PROPERTIES_DOCS,
    value: (source) => text(optionLabel(DEPLOYMENT_MODEL_OPTIONS, source.deploymentModel)),
  },
  {
    field: 'businessCategory',
    path: '/serviceProperties/businessCategory',
    label: 'Business category',
    ...SERVICES,
    docs: SERVICE_PROPERTIES_DOCS,
    value: (source) => {
      const businessCategory = text(optionLabel(BUSINESS_CATEGORY_OPTIONS, source.businessCategory))
      return businessCategory ? [businessCategory] : undefined
    },
  },
  {
    field: 'overview.nextOngoingCertificationDate',
    path: '/serviceProperties/nextOngoingCertificationReportDate',
    label: 'Next ongoing certification date',
    ...SERVICES,
    docs: SERVICE_PROPERTIES_DOCS,
    value: (source) => dateOnly(source.serviceOverview?.nextOngoingCertificationDate),
  },
  { field: 'overview.assessorName', path: '/assessor/name', label: 'Independent assessor name', ...SERVICES, docs: ASSESSOR_DOCS, value: (source) => text(source.serviceOverview?.assessorName) },
  {
    field: 'overview.assessorId',
    path: '/assessor/assessorID',
    label: 'Assessor ID',
    ...SERVICES,
    docs: ASSESSOR_DOCS,
    value: (source) => text(source.serviceOverview?.assessorId),
    invalid: 'Enter the six-digit ID FedRAMP assigned to your assessor.',
  },
  {
    field: 'overview.advisorName',
    path: '/advisors',
    label: 'Advisor name',
    ...SERVICES,
    docs: ASSESSOR_DOCS,
    value: (source) => {
      const name = text(source.serviceOverview?.advisorName)
      return name ? [{ name }] : undefined
    },
  },
  {
    field: 'services',
    path: '/certifiedServices',
    label: 'Service details',
    ...SERVICES,
    docs: `${TRUST_CENTER_FEDRAMP_DATA_DOCS_URL}#certified-services`,
    value: (source) =>
      source.services?.length
        ? source.services.map((service) => ({ serviceName: text(service.name), serviceDescription: text(service.description), dateAvailable: dateOnly(service.dateAvailable) }))
        : undefined,
    items: {
      serviceName: { field: 'name', label: 'Service name' },
      serviceDescription: { field: 'description', label: 'Service description' },
      dateAvailable: { field: 'dateAvailable', label: 'Date available' },
    },
  },
]

export const overviewGuidance = createGuidance({ schema: overviewSchema, references: [commonSchema], mappings: OVERVIEW_MAPPINGS })
