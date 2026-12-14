export const SSO_CALLBACK_ERRORS = ['missing_oauth_params', 'missing_organization_id', 'sso_signin_failed', 'sso_callback_failed', 'sso_callback_error'] as const

export type SsoCallbackError = (typeof SSO_CALLBACK_ERRORS)[number]

export const isSsoCallbackError = (value?: string | null): value is SsoCallbackError => SSO_CALLBACK_ERRORS.some((code) => code === value)

export const SSO_TOKEN_TFA_UNSUPPORTED = 'sso_token_tfa_unsupported'

type SsoTokenError = SsoCallbackError | typeof SSO_TOKEN_TFA_UNSUPPORTED

const SSO_TOKEN_ERROR_MESSAGES: Record<SsoTokenError, string> = {
  sso_signin_failed: 'SSO sign-in failed',
  sso_callback_failed: 'the identity provider callback failed',
  sso_callback_error: 'the identity provider callback could not be processed',
  missing_oauth_params: 'the identity provider returned no authorization code',
  missing_organization_id: 'the organization could not be determined',
  sso_token_tfa_unsupported: 'SSO authorization is not available yet for accounts with two-factor authentication',
}

const isSsoTokenError = (value: string): value is SsoTokenError => value === SSO_TOKEN_TFA_UNSUPPORTED || isSsoCallbackError(value)

export const describeSsoTokenError = (error: string) => (isSsoTokenError(error) ? SSO_TOKEN_ERROR_MESSAGES[error] : 'the authorization could not be completed')
