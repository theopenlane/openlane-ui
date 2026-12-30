import { useInsecureCookies } from '@repo/dally/auth'
import { getCookie } from '@/lib/auth/utils/getCookie'
import { CONFIRM_LOGIN_PATH, REDIRECT_BASE_URL } from '@/lib/auth/utils/redirect'

export const CONFIRM_LOGIN_COOKIE_NAME = 'confirm_login'
export const CONFIRM_LOGIN_RESUME_COOKIE_NAME = 'confirm_login_resume'
export const CONFIRM_LOGIN_COOKIE_MAX_AGE_SECONDS = 5 * 60 // 5min

// returns the confirm login path held in a decoded cookie value, or null when the value is anything else
export const parseConfirmLoginPath = (value?: string | null): string | null => {
  if (!value) {
    return null
  }

  try {
    const parsed = new URL(value, REDIRECT_BASE_URL)

    if (parsed.origin !== REDIRECT_BASE_URL || parsed.pathname !== CONFIRM_LOGIN_PATH) {
      return null
    }

    return `${parsed.pathname}${parsed.search}`
  } catch {
    return null
  }
}

const writeCookie = (name: string, confirmLoginPath: string) => {
  const expires = new Date(Date.now() + CONFIRM_LOGIN_COOKIE_MAX_AGE_SECONDS * 1000).toUTCString()

  document.cookie = `${name}=${encodeURIComponent(confirmLoginPath)}; path=/; expires=${expires}; SameSite=Lax${useInsecureCookies ? '' : '; Secure'}`
}

// marks the next social sign in as a confirmation of the signed in user rather than a new login
export const setConfirmLoginCookie = (confirmLoginPath: string) => writeCookie(CONFIRM_LOGIN_COOKIE_NAME, confirmLoginPath)

// marks a confirmation that still has an organization switch to finish once the second factor is done
export const setConfirmLoginResumeCookie = (confirmLoginPath: string) => writeCookie(CONFIRM_LOGIN_RESUME_COOKIE_NAME, confirmLoginPath)

// returns the confirm login page a finished confirmation should return to, without clearing it
export const readConfirmLoginResume = (): string | null => {
  try {
    return parseConfirmLoginPath(decodeURIComponent(getCookie(CONFIRM_LOGIN_RESUME_COOKIE_NAME) ?? ''))
  } catch {
    return null
  }
}

// reports once whether a confirmation just finished and the page should carry on with the switch
export const takeConfirmLoginResume = (): boolean => {
  const present = readConfirmLoginResume() !== null

  document.cookie = `${CONFIRM_LOGIN_RESUME_COOKIE_NAME}=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;`

  return present
}
