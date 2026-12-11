import { isLoopbackUrl } from '@/lib/auth/utils/loopback'

export const isSafeOAuthRedirect = (value?: string | null): value is string => {
  if (!value || value.includes('#') || !URL.canParse(value)) return false

  const { protocol } = new URL(value)

  if (protocol === 'http:') return isLoopbackUrl(value)

  const isReverseDomainScheme = protocol.includes('.')
  return protocol === 'https:' || isReverseDomainScheme
}
