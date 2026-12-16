'use client'

import { useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { signIn, useSession } from 'next-auth/react'
import { getCookie } from '@/lib/auth/utils/getCookie'
import { buildTfaRedirect, sanitizeLoginRedirect } from '@/lib/auth/utils/redirect'
import { CONNECTED_APPS_HREF } from '@/constants/oauth-routes'
import { SSO_TOKEN_TFA_UNSUPPORTED } from '@/lib/auth/utils/sso-callback-error'
import { clearSsoIntent, clearSsoReturnPath, readSsoIntent, readSsoReturnPath, type SsoIntent, type SsoTokenType } from '@/lib/auth/utils/sso-intent'

const ORG_SETTINGS_URL = '/organization-settings/authentication'
const LOGIN_URL = '/login'

const TOKEN_RETURN_PATHS: Record<SsoTokenType, string> = {
  api: '/developers/api-tokens',
  personal: '/developers/personal-access-tokens',
  oauth: CONNECTED_APPS_HREF,
}

const withQueryParam = (path: string, key: string, value: string) => {
  const url = new URL(path, window.location.origin)
  url.searchParams.set(key, value)
  return `${url.pathname}${url.search}${url.hash}`
}

const getRedirectUrl = (intent: SsoIntent | null, tokenReturnPath: string | null, error?: string, isSuccess = false) => {
  if (tokenReturnPath) return isSuccess ? withQueryParam(tokenReturnPath, 'token_authorized', '1') : withQueryParam(tokenReturnPath, 'error', error ?? '')

  const encodedError = encodeURIComponent(error ?? '')

  if (intent === 'test') {
    if (isSuccess) return `${ORG_SETTINGS_URL}?ssotested=1`
    return `${ORG_SETTINGS_URL}?ssotested=0&error=${encodedError}`
  }

  if (isSuccess) return '/'
  return `${LOGIN_URL}?error=${encodedError}`
}

const SSOCallbackPage: React.FC = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackStartedRef = useRef(false)
  const { data: sessionData, status, update: updateSession } = useSession()

  useEffect(() => {
    const handleSSOCallback = async () => {
      const intent = readSsoIntent()
      const returnPath = readSsoReturnPath()
      const tokenReturnPath = intent && intent !== 'test' ? (returnPath ?? TOKEN_RETURN_PATHS[intent]) : null
      const redirectTo = (error?: string, isSuccess = false) => getRedirectUrl(intent, tokenReturnPath, error, isSuccess)

      try {
        const state = searchParams?.get('state')
        const code = searchParams?.get('code')

        if (!code || !state) {
          console.error('Missing required OAuth parameters')
          router.push(redirectTo('missing_oauth_params'))
          return
        }

        // check cookie or localstorage for the org id
        const organizationId = getCookie('organization_id')

        if (!organizationId) {
          router.push(redirectTo('missing_organization_id'))
          return
        }

        const response = await fetch('/api/auth/sso/callback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            code,
            state,
            organization_id: organizationId,
            intent,
          }),
          credentials: 'include',
        })

        const data = await response.json()

        if (response.ok && data.success) {
          if (intent === 'test') {
            router.replace(redirectTo(undefined, true))
            return
          }

          if (data.tfa_required || (data.tfa_enabled && !data.access_token)) {
            router.replace(tokenReturnPath ? redirectTo(SSO_TOKEN_TFA_UNSUPPORTED) : buildTfaRedirect(sanitizeLoginRedirect(returnPath ?? data.redirect_url)))
            return
          }

          const signInResult = await signIn('credentials', {
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
            session: data.session,
            redirect: false,
            type: 'oidc',
          })

          if (signInResult && !signInResult.error) {
            // we cannot inline this with the if branch above as this is already used for un-authenticated users already
            // else we won't be able to redirect them correctly
            if (sessionData) {
              await updateSession({
                user: {
                  ...sessionData.user,
                  accessToken: data.access_token,
                  activeOrganizationId: organizationId,
                  refreshToken: data.refresh_token,
                },
              })
            }

            router.push(tokenReturnPath ? redirectTo(undefined, true) : sanitizeLoginRedirect(returnPath ?? data.redirect_url, redirectTo(undefined, true)))
            return
          }

          router.push(redirectTo('sso_signin_failed'))
        } else {
          // surface the server's explanation (e.g. authenticated successfully but not a member of the
          // organization) instead of a generic failure code so the login page can guide the user
          const reason = data?.message ? data.message : 'sso_callback_failed'
          router.push(redirectTo(reason))
        }
      } catch {
        router.push(redirectTo('sso_callback_error'))
      } finally {
        clearSsoIntent()
        clearSsoReturnPath()
      }
    }

    if (status === 'loading' || callbackStartedRef.current) return

    callbackStartedRef.current = true
    handleSSOCallback()
  }, [router, searchParams, sessionData, status, updateSession])

  return (
    <div className="flex h-full w-full min-h-screen justify-center items-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-lg font-medium">Completing SSO authentication...</p>
        <p className="text-sm text-gray-600 mt-2">Please wait while we sign you in.</p>
      </div>
    </div>
  )
}

export default SSOCallbackPage
