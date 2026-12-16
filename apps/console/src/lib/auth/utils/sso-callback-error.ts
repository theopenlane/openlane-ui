export const SSO_CALLBACK_ERRORS = ['missing_oauth_params', 'missing_organization_id', 'sso_signin_failed', 'sso_callback_failed', 'sso_callback_error'] as const

export type SsoCallbackError = (typeof SSO_CALLBACK_ERRORS)[number]

export const isSsoCallbackError = (value?: string | null): value is SsoCallbackError => SSO_CALLBACK_ERRORS.some((code) => code === value)

const SSO_TOKEN_ERROR_MESSAGES: Record<SsoCallbackError, string> = {
  sso_signin_failed: 'SSO sign-in failed',
  sso_callback_failed: 'the identity provider callback failed',
  sso_callback_error: 'the identity provider callback could not be processed',
  missing_oauth_params: 'the identity provider returned no authorization code',
  missing_organization_id: 'the organization could not be determined',
}

export const describeSsoTokenError = (error: string) => (isSsoCallbackError(error) ? SSO_TOKEN_ERROR_MESSAGES[error] : 'the authorization could not be completed')
