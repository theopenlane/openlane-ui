import { DnsVerificationDnsVerificationStatus } from '@repo/codegen/src/schema'
import { type TrustCenterNode } from '@/lib/graphql-hooks/trust-center'

export type TTrustCenterStatus = 'LIVE' | 'NOT_LIVE' | 'PENDING'

export const TRUST_CENTER_HOST = 'trust.theopenlane.net'

const getPublicUrlStatus = (customDomain: NonNullable<TrustCenterNode>['customDomain'] | undefined): TTrustCenterStatus => {
  if (!customDomain) return 'LIVE'

  const dnsStatus = customDomain.dnsVerification?.dnsVerificationStatus ?? DnsVerificationDnsVerificationStatus.PENDING
  if (dnsStatus === DnsVerificationDnsVerificationStatus.ACTIVE) return 'LIVE'
  return dnsStatus === DnsVerificationDnsVerificationStatus.PENDING ? 'PENDING' : 'NOT_LIVE'
}

export const getTrustCenterUrlState = (trustCenter: TrustCenterNode | null | undefined) => {
  const isDefaultDomainDisabled = trustCenter?.setting?.disableDefaultDomain === true
  const defaultUrl = trustCenter?.slug ? `https://${TRUST_CENTER_HOST}/${trustCenter.slug}` : ''
  const liveDefaultUrl = isDefaultDomainDisabled ? '' : defaultUrl

  const customDomain = trustCenter?.customDomain

  return {
    isDefaultDomainDisabled,
    defaultUrl,
    liveDefaultUrl,
    needsSetup: !trustCenter?.previewDomain && !customDomain && isDefaultDomainDisabled,
    publicUrl: customDomain?.cnameRecord ?? liveDefaultUrl,
    publicUrlStatus: getPublicUrlStatus(customDomain),
  }
}
