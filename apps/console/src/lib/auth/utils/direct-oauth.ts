import { useInsecureCookies } from '@repo/dally/auth'
import { getCookie } from '@/lib/auth/utils/getCookie'
import { sanitizeLoginRedirect } from '@/lib/auth/utils/redirect'

export const DIRECT_OAUTH_COOKIE_NAME = 'direct_oauth'
const DIRECT_OAUTH_COOKIE_TTL_MS = 5 * 60 * 1000 // 5min
const DIRECT_OAUTH_MARKER = 'true'

const decodeReturnPath = (value: string): string | null => {
  try {
    return sanitizeLoginRedirect(decodeURIComponent(value), '') || null
  } catch {
    return null
  }
}

export const setDirectOAuthCookie = (returnPath?: string | null) => {
  const safeReturnPath = sanitizeLoginRedirect(returnPath, '')
  const value = safeReturnPath ? encodeURIComponent(safeReturnPath) : DIRECT_OAUTH_MARKER
  const expires = new Date(Date.now() + DIRECT_OAUTH_COOKIE_TTL_MS).toUTCString()

  document.cookie = `${DIRECT_OAUTH_COOKIE_NAME}=${value}; path=/; expires=${expires}; SameSite=Lax${useInsecureCookies ? '' : '; Secure'}`
}

export const takeDirectOAuthCookie = (): { present: boolean; returnPath: string | null } => {
  const value = getCookie(DIRECT_OAUTH_COOKIE_NAME)

  if (!value) {
    return { present: false, returnPath: null }
  }

  document.cookie = `${DIRECT_OAUTH_COOKIE_NAME}=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;`

  return { present: true, returnPath: decodeReturnPath(value) }
}
