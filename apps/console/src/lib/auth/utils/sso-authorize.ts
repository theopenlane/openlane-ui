import { startSsoRedirect, type SsoTokenType } from '@/lib/auth/utils/sso-intent'
import { UserFacingError } from '@/utils/graphQlErrorMatcher'

type StartTokenSSOAuthorizationArgs = {
  organizationId: string
  tokenId: string
  tokenType: SsoTokenType
  returnPath?: string
}

type SSOAuthorizeReply = { success?: boolean; redirect_uri?: string; error?: string }

export const startTokenSSOAuthorization = async ({ organizationId, tokenId, tokenType, returnPath }: StartTokenSSOAuthorizationArgs) => {
  const response = await fetch('/api/auth/sso/authorize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ organization_id: organizationId, token_id: tokenId, token_type: tokenType }),
  })
  const data: SSOAuthorizeReply = await response.json().catch(() => ({}))

  if (!response.ok || !data.success || !data.redirect_uri) {
    throw new UserFacingError(data.error || 'SSO authorization failed')
  }

  if (!startSsoRedirect(data.redirect_uri, tokenType, returnPath)) {
    throw new UserFacingError('Enable browser storage for this site so we can return you here after authorizing the token')
  }
}
