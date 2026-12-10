'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useNotification } from '@/hooks/useNotification'
import { useOrganization } from '@/hooks/useOrganization'
import { startSsoRedirect, type SsoTokenType } from '@/lib/auth/utils/sso-intent'
import { isSsoCallbackError, type SsoCallbackError } from '@/lib/auth/utils/sso-callback-error'

const SSO_TOKEN_ERROR_MESSAGES: Record<SsoCallbackError, string> = {
  sso_signin_failed: 'SSO sign-in failed during token authorization',
  sso_callback_failed: 'SSO callback failed during token authorization',
  sso_callback_error: 'SSO callback error occurred during token authorization',
  missing_oauth_params: 'Missing OAuth parameters during token authorization',
  missing_organization_id: 'Missing organization ID during token authorization',
}

type UseSSOAuthorizeProps = {
  tokenType: SsoTokenType
  tokenId: string
}

export const useSSOAuthorize = ({ tokenType, tokenId }: UseSSOAuthorizeProps) => {
  const [isAuthorizingSSO, setIsAuthorizingSSO] = useState(false)
  const { currentOrgId } = useOrganization()
  const { errorNotification } = useNotification()

  const handleSSOAuthorize = async (orgId?: string) => {
    try {
      setIsAuthorizingSSO(true)
      const response = await fetch('/api/auth/sso/authorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ organization_id: orgId ?? currentOrgId, token_id: tokenId, token_type: tokenType }),
      })
      const data = await response.json()
      if (response.ok && data.success && data.redirect_uri) {
        if (!startSsoRedirect(data.redirect_uri, tokenType)) {
          throw new Error('Enable browser storage for this site so we can return you here after authorizing the token')
        }
      } else {
        throw new Error(data.error || 'SSO authorization failed')
      }
    } catch (error) {
      console.error('SSO authorization error:', error)
      errorNotification({
        title: 'SSO Authorization Failed',
        description: error instanceof Error ? error.message : 'An error occurred during SSO authorization',
      })
    } finally {
      setIsAuthorizingSSO(false)
    }
  }

  return { handleSSOAuthorize, isAuthorizingSSO }
}

// notifies on the result of an SSO token authorization when the callback returns to the page
export const useSSOAuthorizeResultNotification = () => {
  const searchParams = useSearchParams()
  const { successNotification, errorNotification } = useNotification()

  useEffect(() => {
    const tokenAuthorized = searchParams?.get('token_authorized')
    const error = searchParams?.get('error')

    if (tokenAuthorized === '1') {
      successNotification({
        title: 'Success!',
        description: `Token successfully authorized via SSO!`,
      })
      return
    }

    if (!error) {
      return
    }

    errorNotification({
      title: 'Error',
      description: `Token authorization failed: ${isSsoCallbackError(error) ? SSO_TOKEN_ERROR_MESSAGES[error] : 'the authorization could not be completed'}`,
    })
  }, [searchParams, errorNotification, successNotification])
}
