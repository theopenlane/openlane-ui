'use client'

import { useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { useNotification } from '@/hooks/useNotification'
import { describeSsoTokenError } from '@/lib/auth/utils/sso-callback-error'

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
      description: `${subject} authorization failed: ${describeSsoTokenError(error)}`,
    })
  }, [searchParams, subject, errorNotification, successNotification])
}
