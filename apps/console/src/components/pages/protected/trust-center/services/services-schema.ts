import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  TrustCenterSettingTrustCenterCertificationClass,
  TrustCenterSettingTrustCenterCertificationPath,
  TrustCenterSettingTrustCenterCertificationType,
  TrustCenterSettingTrustCenterBusinessCategory,
  TrustCenterSettingTrustCenterDeploymentModel,
  TrustCenterSettingTrustCenterServiceModel,
} from '@repo/codegen/src/schema'
import { type TSettingFieldInputs, type TSettingSource } from '../shared/setting-section-page'
import { type TTrustCenterService, type TTrustCenterServiceOverview } from '../shared/setting-json-types'

const overviewSchema = z.object({
  name: z.string(),
  acronym: z.string(),
  description: z.string(),
  securityCategory: z.string(),
  fedrampPackageId: z.string(),
  ueiNumber: z.string(),
  assessorName: z.string(),
  assessorId: z.string(),
  advisorName: z.string(),
  nextOngoingCertificationDate: z.string(),
})

const serviceSchema = z.object({
  name: z.string().trim().min(1, 'Service name is required'),
  securityCategory: z.string(),
  description: z.string(),
  dateAvailable: z.string(),
  inScope: z.boolean().nullable(),
  certified: z.boolean().nullable(),
})

export const servicesSchema = z.object({
  overview: overviewSchema,
  serviceModel: z.enum(TrustCenterSettingTrustCenterServiceModel).nullable(),
  deploymentModel: z.enum(TrustCenterSettingTrustCenterDeploymentModel).nullable(),
  businessCategory: z.enum(TrustCenterSettingTrustCenterBusinessCategory).nullable(),
  certificationType: z.enum(TrustCenterSettingTrustCenterCertificationType).nullable(),
  certificationPath: z.enum(TrustCenterSettingTrustCenterCertificationPath).nullable(),
  certificationClass: z.enum(TrustCenterSettingTrustCenterCertificationClass).nullable(),
  services: z.array(serviceSchema),
})

export type ServicesFormValues = z.infer<typeof servicesSchema>

export type ServiceOverviewFormValues = ServicesFormValues['overview']

export type ServiceFormValues = ServicesFormValues['services'][number]

export const EMPTY_SERVICE: ServiceFormValues = { name: '', securityCategory: '', description: '', dateAvailable: '', inScope: null, certified: null }

const EMPTY_OVERVIEW: ServiceOverviewFormValues = {
  name: '',
  acronym: '',
  description: '',
  securityCategory: '',
  fedrampPackageId: '',
  ueiNumber: '',
  assessorName: '',
  assessorId: '',
  advisorName: '',
  nextOngoingCertificationDate: '',
}

export const toServicesFormValues = (source: TSettingSource): ServicesFormValues => {
  const overview: TTrustCenterServiceOverview = source.serviceOverview ?? {}
  const services: TTrustCenterService[] = source.services ?? []

  return {
    overview: {
      name: overview.name ?? '',
      acronym: overview.acronym ?? '',
      description: overview.description ?? '',
      securityCategory: overview.securityCategory ?? '',
      fedrampPackageId: overview.fedrampPackageId ?? '',
      ueiNumber: overview.ueiNumber ?? '',
      assessorName: overview.assessorName ?? '',
      assessorId: overview.assessorId ?? '',
      advisorName: overview.advisorName ?? '',
      nextOngoingCertificationDate: overview.nextOngoingCertificationDate ?? '',
    },
    serviceModel: source.serviceModel ?? null,
    deploymentModel: source.deploymentModel ?? null,
    businessCategory: source.businessCategory ?? null,
    certificationType: source.certificationType ?? null,
    certificationPath: source.certificationPath ?? null,
    certificationClass: source.certificationClass ?? null,
    services: services.map((service) => ({
      name: service.name,
      securityCategory: service.securityCategory ?? '',
      description: service.description ?? '',
      dateAvailable: service.dateAvailable ?? '',
      inScope: service.inScope ?? null,
      certified: service.certified ?? null,
    })),
  }
}

const withoutEmptyText = (values: Record<string, string>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(values)
      .map(([name, value]) => [name, value.trim()])
      .filter(([, value]) => value !== ''),
  )

const toServiceInput = ({ inScope, certified, ...text }: ServiceFormValues) => ({
  ...withoutEmptyText(text),
  ...(inScope === null ? {} : { inScope }),
  ...(certified === null ? {} : { certified }),
})

export const SERVICES_FIELD_INPUTS = {
  overview: (overview) => {
    const serviceOverview = withoutEmptyText(overview)
    return Object.keys(serviceOverview).length > 0 ? { serviceOverview } : { clearServiceOverview: true }
  },
  serviceModel: (serviceModel) => (serviceModel ? { serviceModel } : { clearServiceModel: true }),
  deploymentModel: (deploymentModel) => (deploymentModel ? { deploymentModel } : { clearDeploymentModel: true }),
  businessCategory: (businessCategory) => (businessCategory ? { businessCategory } : { clearBusinessCategory: true }),
  certificationType: (certificationType) => (certificationType ? { certificationType } : { clearCertificationType: true }),
  certificationPath: (certificationPath) => (certificationPath ? { certificationPath } : { clearCertificationPath: true }),
  certificationClass: (certificationClass) => (certificationClass ? { certificationClass } : { clearCertificationClass: true }),
  services: (services) => (services.length > 0 ? { services: services.map(toServiceInput) } : { clearServices: true }),
} satisfies TSettingFieldInputs<ServicesFormValues>

export const useServicesForm = () =>
  useForm<ServicesFormValues>({
    resolver: zodResolver(servicesSchema),
    defaultValues: {
      overview: EMPTY_OVERVIEW,
      serviceModel: null,
      deploymentModel: null,
      businessCategory: null,
      certificationType: null,
      certificationPath: null,
      certificationClass: null,
      services: [],
    },
  })
