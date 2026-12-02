import { safeGetItem, safeRemoveItem, safeSetItem } from '@/lib/storage/safe-local-storage'

const SSO_INTENT_STORAGE_KEY = 'sso_intent'
const SSO_RETURN_PATH_STORAGE_KEY = 'sso_return_path'
const SSO_INTENT_TTL_MS = 10 * 60 * 1000

export type SsoTokenType = 'api' | 'personal'
export type SsoIntent = 'test' | SsoTokenType

const isSsoIntent = (value?: string): value is SsoIntent => value === 'test' || value === 'api' || value === 'personal'

export const readSsoIntent = (): SsoIntent | null => {
  const [intent, startedAt] = (safeGetItem(SSO_INTENT_STORAGE_KEY) ?? '').split(':')

  if (!isSsoIntent(intent)) return null

  const startedAtMs = Number(startedAt)

  return Number.isFinite(startedAtMs) && Date.now() - startedAtMs <= SSO_INTENT_TTL_MS ? intent : null
}

export const clearSsoIntent = () => {
  safeRemoveItem(SSO_INTENT_STORAGE_KEY)
}

// readSsoReturnPath returns the page the user was heading to when they started signing in with SSO
export const readSsoReturnPath = (): string | null => {
  const stored = safeGetItem(SSO_RETURN_PATH_STORAGE_KEY) ?? ''
  const separator = stored.indexOf(':')
  const startedAtMs = Number(stored.slice(0, separator))
  const returnPath = stored.slice(separator + 1)

  return separator > 0 && returnPath && Number.isFinite(startedAtMs) && Date.now() - startedAtMs <= SSO_INTENT_TTL_MS ? returnPath : null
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

  // a flow that declares no return path clears an abandoned one, the same way it does for the intent
  if (!returnPath || !safeSetItem(SSO_RETURN_PATH_STORAGE_KEY, `${Date.now()}:${returnPath}`)) {
    clearSsoReturnPath()
  }

  window.location.assign(redirectUri)

  return true
}
