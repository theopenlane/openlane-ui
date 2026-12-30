import { type AuthenticationResponseJSON, type RegistrationResponseJSON } from '@simplewebauthn/browser'
import useSWR from 'swr'
import { startSsoRedirect } from '@/lib/auth/utils/sso-intent'
import { buildConfirmLoginRedirect } from '@/lib/auth/utils/redirect'

export interface LoginUser {
  username: string
  password: string
}

export interface RegisterUser {
  username: string
  password: string
  confirmedPassword?: string
  token?: string
  email: string
}

export interface ResendVerificationEmail {
  email: string
}

export interface PasskeyRegOptionsInput {
  email: string
  name?: string
}

export interface PasskeySignInOptionsInput {
  email: string
}

export interface RegistrationVerificationInput {
  attestationResponse: RegistrationResponseJSON
}

export interface AuthVerificationInput {
  assertionResponse: AuthenticationResponseJSON
}

export interface HttpResponse<T> extends Response {
  message?: T
}

export interface SwitchOrganization {
  target_organization_id: string
}

export interface SwitchOrganizationResponse {
  access_token?: string
  refresh_token?: string
  session?: string
  message?: string
  needs_sso?: boolean
  needs_login?: boolean
  needs_tfa?: boolean
  target_organization_id?: string
  redirect_uri?: string
}

type RegisterUserResponse<T> = { ok: true; data: T } | { ok: false; message: string }

export async function registerUser<T>(arg: RegisterUser): Promise<RegisterUserResponse<T>> {
  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(arg),
    })

    const json = await response.json()

    if (response.ok) {
      return { ok: true, data: json }
    } else {
      return { ok: false, message: json?.error ?? 'Unknown error' }
    }
  } catch {
    return { ok: false, message: 'Network error' }
  }
}

export async function resendVerification<T>(arg: ResendVerificationEmail) {
  const fData: HttpResponse<T> = await fetch('/api/auth/resend', {
    method: 'POST',
    body: JSON.stringify(arg),
  })
  try {
    const fDataMessage = await fData.json()
    fData.message = fDataMessage.error
    return fData
  } catch {
    return { message: 'error' }
  }
}

export const useVerifyUser = (arg: string | null) => {
  const { data, isLoading, error } = useSWR(
    arg ? `/api/auth/verify?token=${arg}` : null,
    async (url) => {
      return (await fetch(url)).json()
    },
    {
      revalidateOnFocus: false,
      revalidateOnMount: true,
      refreshInterval: 0,
      revalidateIfStale: false,
    },
  )
  return {
    verified: data,
    isLoading,
    error,
  }
}

export interface AcceptInviteResponse {
  success?: boolean
  error?: string
  access_token?: string
  refresh_token?: string
  joined_org_id?: string
  needs_login?: boolean
  needs_sso?: boolean
  tfa_required?: boolean
}

export const acceptOrganizationInvite = async (token: string): Promise<AcceptInviteResponse> => {
  const response = await fetch('/api/auth/invite', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  })

  if (response.status === 401 || response.status >= 500) {
    throw new Error('Unable to accept the invitation')
  }

  return response.json()
}

export async function getPasskeyRegOptions<T>(arg: PasskeyRegOptionsInput) {
  const fData: HttpResponse<T> = await fetch('/api/auth/registration-options', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(arg),
    credentials: 'include',
  })

  const data = await fData.json()
  try {
    return data
  } catch {
    return { message: 'error' }
  }
}

export async function verifyRegistration<T>(arg: RegistrationVerificationInput) {
  const fData: HttpResponse<T> = await fetch('/api/auth/registration-verification', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(arg.attestationResponse),
    credentials: 'include',
  })
  try {
    return await fData.json()
  } catch {
    return { message: 'error' }
  }
}

export async function getPasskeySignInOptions<T>(arg: PasskeySignInOptionsInput) {
  const fData: HttpResponse<T> = await fetch('/api/auth/signin-options', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(arg),
    credentials: 'include',
  })

  const data = await fData.json()
  try {
    return data
  } catch {
    return { message: 'error' }
  }
}

export async function verifyAuthentication<T>(arg: AuthVerificationInput) {
  const fData: HttpResponse<T> = await fetch('/api/auth/authentication-verification', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(arg.assertionResponse),
  })
  try {
    return await fData.json()
  } catch {
    return { message: 'error' }
  }
}

export const handleSSORedirect = (response: Pick<SwitchOrganizationResponse, 'needs_sso' | 'needs_login' | 'target_organization_id' | 'redirect_uri'>, returnPath?: string): boolean => {
  if (response?.needs_sso && response?.redirect_uri) {
    startSsoRedirect(response.redirect_uri, undefined, returnPath)
    return true
  }

  if (response?.needs_login) {
    window.location.assign(buildConfirmLoginRedirect(returnPath, response.target_organization_id))
    return true
  }

  return false
}

export async function switchOrganization(arg: SwitchOrganization): Promise<SwitchOrganizationResponse> {
  const fData = await fetch('/api/auth/switch-organization', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(arg),
  })
  try {
    const payload: SwitchOrganizationResponse & { error?: string } = await fData.json()
    return { ...payload, target_organization_id: arg.target_organization_id, message: payload.error ?? payload.message }
  } catch {
    return { message: 'error' }
  }
}
