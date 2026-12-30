const LOGIN_PATH = '/login'
const TFA_PATH = '/tfa'
export const CONFIRM_LOGIN_PATH = '/confirm-login'
const AUTH_PATHS = [LOGIN_PATH, TFA_PATH, CONFIRM_LOGIN_PATH]
const DEFAULT_REDIRECT_PATH = '/'
export const REDIRECT_BASE_URL = 'https://openlane.local'

const parseRedirectPath = (redirect: string): { path: string; pathname: string } | null => {
  const trimmedRedirect = redirect.trim()

  if (!trimmedRedirect || !trimmedRedirect.startsWith('/') || trimmedRedirect.startsWith('//')) {
    return null
  }

  try {
    const parsed = new URL(trimmedRedirect, REDIRECT_BASE_URL)
    if (parsed.origin !== REDIRECT_BASE_URL || parsed.pathname.startsWith('//')) {
      return null
    }

    return {
      path: `${parsed.pathname}${parsed.search}${parsed.hash}`,
      pathname: parsed.pathname,
    }
  } catch {
    return null
  }
}

const isBlockedRedirectPath = (pathname: string) => {
  return AUTH_PATHS.some((authPath) => pathname === authPath || pathname.startsWith(`${authPath}/`))
}

export const sanitizeLoginRedirect = (redirect?: string | null, fallback = DEFAULT_REDIRECT_PATH) => {
  if (!redirect) {
    return fallback
  }

  const parsed = parseRedirectPath(redirect)

  if (!parsed || isBlockedRedirectPath(parsed.pathname)) {
    return fallback
  }

  return parsed.path
}

const isRootRedirectPath = (path: string) => {
  const parsed = parseRedirectPath(path)

  return !parsed || parsed.pathname === DEFAULT_REDIRECT_PATH
}

const buildAuthRedirect = (basePath: string, redirect?: string | null) => {
  if (!redirect) {
    return basePath
  }

  const sanitized = sanitizeLoginRedirect(redirect)

  if (isRootRedirectPath(sanitized)) {
    return basePath
  }

  return `${basePath}?redirect=${encodeURIComponent(sanitized)}`
}

export const buildLoginRedirect = (redirect?: string | null) => buildAuthRedirect(LOGIN_PATH, redirect)

export const buildTfaRedirect = (redirect?: string | null) => buildAuthRedirect(TFA_PATH, redirect)

export const buildConfirmLoginRedirect = (redirect?: string | null, organizationId?: string) => {
  const params = new URLSearchParams()

  const sanitized = sanitizeLoginRedirect(redirect)
  if (!isRootRedirectPath(sanitized)) {
    params.set('redirect', sanitized)
  }

  if (organizationId) {
    params.set('organization_id', organizationId)
  }

  const query = params.toString()

  return query ? `${CONFIRM_LOGIN_PATH}?${query}` : CONFIRM_LOGIN_PATH
}
