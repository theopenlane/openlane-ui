import { UserAuthProvider } from '@repo/codegen/src/schema'
import { getEnumLabel } from './common-enum'

export const AUTH_PROVIDER_LABELS: Record<UserAuthProvider, string> = {
  [UserAuthProvider.CREDENTIALS]: 'Credentials',
  [UserAuthProvider.GITHUB]: 'GitHub',
  [UserAuthProvider.GOOGLE]: 'Google',
  [UserAuthProvider.OIDC]: 'OIDC',
  [UserAuthProvider.WEBAUTHN]: 'Passkey',
}

export const getAuthProviderLabel = (provider: UserAuthProvider): string => AUTH_PROVIDER_LABELS[provider] ?? getEnumLabel(provider)
