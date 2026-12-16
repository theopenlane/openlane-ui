'use client'

import { useState } from 'react'
import { useNotification } from '@/hooks/useNotification'
import { useOrganization } from '@/hooks/useOrganization'
import { startTokenSSOAuthorization } from '@/lib/auth/utils/sso-authorize'
import { type SsoTokenType } from '@/lib/auth/utils/sso-intent'

type UseSSOAuthorizeProps = {
  tokenType: SsoTokenType
  tokenId: string
}

export const useSSOAuthorize = ({ tokenType, tokenId }: UseSSOAuthorizeProps) => {
  const [isAuthorizingSSO, setIsAuthorizingSSO] = useState(false)
  const { currentOrgId } = useOrganization()
  const { errorNotification } = useNotification()

  const handleSSOAuthorize = async (orgId?: string) => {
    const organizationId = orgId ?? currentOrgId
    if (!organizationId) return

    try {
      setIsAuthorizingSSO(true)
      await startTokenSSOAuthorization({ organizationId, tokenId, tokenType })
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
