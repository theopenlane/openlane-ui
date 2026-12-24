import { DnsVerificationDnsVerificationStatus } from '@repo/codegen/src/schema'
import { type TrustCenterNode } from '@/lib/graphql-hooks/trust-center'

export const TRUST_CENTER_HOST = 'trust.theopenlane.net'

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
    isPublicUrlVerified: !customDomain || customDomain.dnsVerification?.dnsVerificationStatus === DnsVerificationDnsVerificationStatus.ACTIVE,
  }
}
