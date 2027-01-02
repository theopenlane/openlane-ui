export type TTrustCenterContact = {
  type: string
  name?: string
  email?: string
}

export type TTrustCenterServiceOverview = {
  name?: string
  acronym?: string
  description?: string
  securityCategory?: string
  fedrampPackageId?: string
  ueiNumber?: string
  assessorName?: string
  assessorId?: string
  advisorName?: string
  nextOngoingCertificationDate?: string
  lastUpdated?: string
}

export type TTrustCenterService = {
  name: string
  description?: string
  securityCategory?: string
  dateAvailable?: string
  inScope?: boolean
  certified?: boolean
}
