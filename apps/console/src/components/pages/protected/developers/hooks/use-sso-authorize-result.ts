'use client'

import { useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { useNotification } from '@/hooks/useNotification'
import { isSsoCallbackError, type SsoCallbackError } from '@/lib/auth/utils/sso-callback-error'

const SSO_TOKEN_ERROR_MESSAGES: Record<SsoCallbackError, string> = {
  sso_signin_failed: 'SSO sign-in failed during authorization',
  sso_callback_failed: 'SSO callback failed during authorization',
  sso_callback_error: 'SSO callback error occurred during authorization',
  missing_oauth_params: 'Missing OAuth parameters during authorization',
  missing_organization_id: 'Missing organization ID during authorization',
}

export const useSSOAuthorizeResultNotification = (subject: string) => {
  const searchParams = useSearchParams()
  const { successNotification, errorNotification } = useNotification()

  useEffect(() => {
    const tokenAuthorized = searchParams?.get('token_authorized')
    const error = searchParams?.get('error')

    if (tokenAuthorized === '1') {
      successNotification({ title: 'Success!', description: `${subject} successfully authorized via SSO!` })
      return
    }

    if (!error) {
      return
    }

    errorNotification({
      title: 'Error',
      description: `${subject} authorization failed: ${isSsoCallbackError(error) ? SSO_TOKEN_ERROR_MESSAGES[error] : 'the authorization could not be completed'}`,
    })
  }, [searchParams, subject, errorNotification, successNotification])
}
