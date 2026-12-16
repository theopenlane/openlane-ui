import { safeGetItem, safeRemoveItem, safeSetItem } from '@/lib/storage/safe-local-storage'
import { sanitizeLoginRedirect } from '@/lib/auth/utils/redirect'

const SSO_INTENT_STORAGE_KEY = 'sso_intent'
const SSO_RETURN_PATH_STORAGE_KEY = 'sso_return_path'
const SSO_INTENT_TTL_MS = 10 * 60 * 1000 // 10min

const SSO_TOKEN_TYPES = ['api', 'personal', 'oauth'] as const

export type SsoTokenType = (typeof SSO_TOKEN_TYPES)[number]
export type SsoIntent = 'test' | SsoTokenType

export const isFreshStartedAt = (startedAtMs: number, ttlMs = SSO_INTENT_TTL_MS) => {
  const ageMs = Date.now() - startedAtMs

  return Number.isFinite(ageMs) && ageMs >= 0 && ageMs <= ttlMs
}

export const isSsoTokenType = (value?: string): value is SsoTokenType => SSO_TOKEN_TYPES.some((type) => type === value)

const isSsoIntent = (value?: string): value is SsoIntent => value === 'test' || isSsoTokenType(value)

export const readSsoIntent = (): SsoIntent | null => {
  const [intent, startedAt] = (safeGetItem(SSO_INTENT_STORAGE_KEY) ?? '').split(':')

  if (!isSsoIntent(intent)) return null

  return isFreshStartedAt(Number(startedAt)) ? intent : null
}

export const clearSsoIntent = () => {
  safeRemoveItem(SSO_INTENT_STORAGE_KEY)
}

export const readSsoReturnPath = (): string | null => {
  const stored = safeGetItem(SSO_RETURN_PATH_STORAGE_KEY) ?? ''
  const separator = stored.indexOf(':')
  const returnPath = sanitizeLoginRedirect(stored.slice(separator + 1), '')

  return separator > 0 && returnPath && isFreshStartedAt(Number(stored.slice(0, separator))) ? returnPath : null
}

export const clearSsoReturnPath = () => {
  safeRemoveItem(SSO_RETURN_PATH_STORAGE_KEY)
}

export const startSsoRedirect = (redirectUri: string, intent?: SsoIntent, returnPath?: string | null): boolean => {
  if (intent && !safeSetItem(SSO_INTENT_STORAGE_KEY, `${intent}:${Date.now()}`)) {
    return false
  }

  if (!intent) {
    clearSsoIntent()
  }

  const safeReturnPath = sanitizeLoginRedirect(returnPath, '')

  if (!safeReturnPath || !safeSetItem(SSO_RETURN_PATH_STORAGE_KEY, `${Date.now()}:${safeReturnPath}`)) {
    clearSsoReturnPath()
  }

  window.location.assign(redirectUri)

  return true
}
