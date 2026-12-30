import {
  NoteTrustCenterUpdateType,
  TrustCenterSettingTrustCenterCertificationClass,
  TrustCenterSettingTrustCenterCertificationPath,
  TrustCenterSettingTrustCenterCertificationType,
  TrustCenterSettingTrustCenterBusinessCategory,
  TrustCenterSettingTrustCenterDeploymentModel,
  TrustCenterSettingTrustCenterServiceModel,
} from '@repo/codegen/src/schema'
import { enumToOptions } from '@/components/shared/enum-mapper/common-enum'

export type TOption = { value: string; label: string }

export const SERVICE_MODEL_OPTIONS: TOption[] = enumToOptions(TrustCenterSettingTrustCenterServiceModel, {
  [TrustCenterSettingTrustCenterServiceModel.SAAS]: 'SaaS',
  [TrustCenterSettingTrustCenterServiceModel.PAAS]: 'PaaS',
  [TrustCenterSettingTrustCenterServiceModel.IAAS]: 'IaaS',
})

export const BUSINESS_CATEGORY_OPTIONS: TOption[] = enumToOptions(TrustCenterSettingTrustCenterBusinessCategory, {
  [TrustCenterSettingTrustCenterBusinessCategory.ACCOUNTING]: 'Accounting',
  [TrustCenterSettingTrustCenterBusinessCategory.ANALYTICS]: 'Analytics',
  [TrustCenterSettingTrustCenterBusinessCategory.ARTIFICIAL_INTELLIGENCE]: 'Artificial Intelligence (AI)',
  [TrustCenterSettingTrustCenterBusinessCategory.COLLABORATION]: 'Collaboration',
  [TrustCenterSettingTrustCenterBusinessCategory.COMMUNICATION]: 'Communication',
  [TrustCenterSettingTrustCenterBusinessCategory.CONSTRUCTION]: 'Construction',
  [TrustCenterSettingTrustCenterBusinessCategory.CONTACT_CENTER]: 'Contact Center',
  [TrustCenterSettingTrustCenterBusinessCategory.CONTENT_MANAGEMENT_SYSTEM]: 'Content Management System (CMS)',
  [TrustCenterSettingTrustCenterBusinessCategory.CUSTOMER_RELATIONS_MANAGEMENT]: 'Customer Relations Management (CRM)',
  [TrustCenterSettingTrustCenterBusinessCategory.CUSTOMER_SERVICE]: 'Customer Service',
  [TrustCenterSettingTrustCenterBusinessCategory.CYBERSECURITY_AND_RISK_MANAGEMENT]: 'Cybersecurity & Risk Management',
  [TrustCenterSettingTrustCenterBusinessCategory.DATA_MANAGEMENT]: 'Data Management',
  [TrustCenterSettingTrustCenterBusinessCategory.DESIGN_AND_MULTIMEDIA]: 'Design & Multimedia',
  [TrustCenterSettingTrustCenterBusinessCategory.DEVELOPMENT_TOOLS]: 'Development Tools',
  [TrustCenterSettingTrustCenterBusinessCategory.EDUCATION_AND_TRAINING]: 'Education & Training',
  [TrustCenterSettingTrustCenterBusinessCategory.FINANCE]: 'Finance',
  [TrustCenterSettingTrustCenterBusinessCategory.FLEET_MANAGEMENT]: 'Fleet Management',
  [TrustCenterSettingTrustCenterBusinessCategory.GOVERNANCE_RISK_AND_COMPLIANCE]: 'Governance, Risk, and Compliance (GRC)',
  [TrustCenterSettingTrustCenterBusinessCategory.GRANT_MANAGEMENT]: 'Grant Management',
  [TrustCenterSettingTrustCenterBusinessCategory.HEALTH_AND_WELLNESS]: 'Health & Wellness',
  [TrustCenterSettingTrustCenterBusinessCategory.HUMAN_RESOURCES]: 'Human Resources',
  [TrustCenterSettingTrustCenterBusinessCategory.LAW_ENFORCEMENT]: 'Law Enforcement',
  [TrustCenterSettingTrustCenterBusinessCategory.LEARNING_MANAGEMENT]: 'Learning Management',
  [TrustCenterSettingTrustCenterBusinessCategory.LEGAL_AND_POLICY]: 'Legal & Policy',
  [TrustCenterSettingTrustCenterBusinessCategory.MARKETING_AND_SALES]: 'Marketing & Sales',
  [TrustCenterSettingTrustCenterBusinessCategory.MEDIA]: 'Media',
  [TrustCenterSettingTrustCenterBusinessCategory.MOBILE_DEVICE_MANAGEMENT]: 'Mobile Device Management (MDM)',
  [TrustCenterSettingTrustCenterBusinessCategory.NETWORK_MANAGEMENT]: 'Network Management',
  [TrustCenterSettingTrustCenterBusinessCategory.OPERATIONS_MANAGEMENT]: 'Operations Management',
  [TrustCenterSettingTrustCenterBusinessCategory.RESEARCH]: 'Research',
  [TrustCenterSettingTrustCenterBusinessCategory.STORAGE]: 'Storage',
  [TrustCenterSettingTrustCenterBusinessCategory.SYSTEM_ADMINISTRATION]: 'System Administration',
  [TrustCenterSettingTrustCenterBusinessCategory.TALENT_DEVELOPMENT]: 'Talent Development',
  [TrustCenterSettingTrustCenterBusinessCategory.TALENT_MANAGEMENT]: 'Talent Management',
  [TrustCenterSettingTrustCenterBusinessCategory.TRAVEL_MANAGEMENT]: 'Travel Management',
  [TrustCenterSettingTrustCenterBusinessCategory.VIRTUAL_PRIVATE_NETWORK]: 'Virtual Private Network (VPN)',
})

export const DEPLOYMENT_MODEL_OPTIONS: TOption[] = enumToOptions(TrustCenterSettingTrustCenterDeploymentModel, {
  [TrustCenterSettingTrustCenterDeploymentModel.PUBLIC_CLOUD]: 'Public Cloud',
  [TrustCenterSettingTrustCenterDeploymentModel.GOVERNMENT_ONLY_CLOUD]: 'Government-Only Cloud',
  [TrustCenterSettingTrustCenterDeploymentModel.HYBRID_CLOUD]: 'Hybrid Cloud',
  [TrustCenterSettingTrustCenterDeploymentModel.COMMUNITY_CLOUD]: 'Community Cloud',
  [TrustCenterSettingTrustCenterDeploymentModel.GOVERNMENT_COMMUNITY_CLOUD]: 'Government Community Cloud',
})

export const CERTIFICATION_TYPE_OPTIONS: TOption[] = enumToOptions(TrustCenterSettingTrustCenterCertificationType, {
  [TrustCenterSettingTrustCenterCertificationType.TWENTY_X]: '20x',
  [TrustCenterSettingTrustCenterCertificationType.REV5]: 'Rev5',
})

export const CERTIFICATION_PATH_OPTIONS: TOption[] = enumToOptions(TrustCenterSettingTrustCenterCertificationPath)

export const CERTIFICATION_CLASS_OPTIONS: TOption[] = enumToOptions(TrustCenterSettingTrustCenterCertificationClass)

export const UPDATE_TYPE_OPTIONS: TOption[] = enumToOptions(NoteTrustCenterUpdateType)

export const CONTACT_TYPE_SUGGESTIONS = ['Security', 'Sales', 'Primary']

export const optionLabel = (options: TOption[], value: string | null | undefined): string => options.find((option) => option.value === value)?.label ?? ''
