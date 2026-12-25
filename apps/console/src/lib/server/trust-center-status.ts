import 'server-only'
import { createHmac, randomUUID } from 'node:crypto'
import { DnsVerificationDnsVerificationStatus } from '@repo/codegen/src/schema'
import { getTrustCenterUrlState } from '@/components/pages/protected/trust-center/shared/trust-center-urls'
import { type TrustCenterNode } from '@/lib/graphql-hooks/trust-center'
import { resolvePublicHost } from '@/lib/server/public-host'
import { type TTrustCenterStatus, type TTrustCenterStatusResponse } from '@/types/trust-center-status'
import { toHostname } from '@/utils/normalizeUrl'

const IDENTITY_PATH = '/.well-known/openlane-trust-center'
const PROOF_HEADER = 'x-openlane-trust-center-proof'
const REQUEST_TIMEOUT_MS = 10_000 // 10s
const HTTP_NO_CONTENT = 204
const HTTP_SERVER_ERROR = 500
const INCONCLUSIVE_STATUSES = new Set([401, 403, 408, 425, 429])

const signChallenge = (challenge: string, trustCenterId: string) => createHmac('sha256', trustCenterId).update(challenge).digest('hex')

const requestStatus = async (identityUrl: URL, trustCenterId: string): Promise<TTrustCenterStatus> => {
  const challenge = randomUUID()
  const url = new URL(identityUrl)
  url.searchParams.set('challenge', challenge)

  try {
    const response = await fetch(url, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
    await response.body?.cancel()

    if (response.status === HTTP_NO_CONTENT && response.headers.get(PROOF_HEADER) === signChallenge(challenge, trustCenterId)) return 'LIVE'
    if (response.status >= HTTP_SERVER_ERROR || INCONCLUSIVE_STATUSES.has(response.status)) return 'UNKNOWN'
    return 'NOT_LIVE'
  } catch (error) {
    console.warn('[trust-center-status] request failed:', url.hostname, error)
    return 'UNKNOWN'
  }
}

const checkStatus = async (trustCenter: NonNullable<TrustCenterNode>, publicUrl: string, isPublicUrlVerified: boolean): Promise<TTrustCenterStatus> => {
  const { customDomain, id, slug } = trustCenter

  if (!isPublicUrlVerified) {
    const dnsStatus = customDomain?.dnsVerification?.dnsVerificationStatus ?? DnsVerificationDnsVerificationStatus.PENDING
    return dnsStatus === DnsVerificationDnsVerificationStatus.PENDING ? 'PENDING' : 'NOT_LIVE'
  }

  const hostname = toHostname(publicUrl)
  if (!hostname) return 'NOT_LIVE'

  const host = await resolvePublicHost(hostname)
  if (host === 'unknown') return 'UNKNOWN'
  if (host === 'unreachable') return 'NOT_LIVE'

  const url = new URL(IDENTITY_PATH, `https://${hostname}`)
  if (!customDomain && slug) url.searchParams.set('slug', slug)

  return requestStatus(url, id)
}

export const getTrustCenterStatus = async (trustCenter: NonNullable<TrustCenterNode>): Promise<TTrustCenterStatusResponse> => {
  const { publicUrl, isPublicUrlVerified } = getTrustCenterUrlState(trustCenter)
  const status = await checkStatus(trustCenter, publicUrl, isPublicUrlVerified)

  return { status, publicUrl, isPublicUrlVerified }
}
