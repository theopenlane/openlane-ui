import { useMutation, useQuery } from '@tanstack/react-query'
import { type OauthGrantOAuthGrantKind } from '@repo/codegen/src/schema'
import { isOAuthRequestId } from '@/lib/oauth/request-id'
import { type OAuthAuthorizationRequest } from '@/lib/oauth/consent-access'

type ErrorBody = { error?: string; details?: string }

export class OAuthConsentError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

const readResponse = async <T>(response: Response): Promise<T> => {
  if (response.ok) return response.json() as Promise<T>

  const body: ErrorBody = await response.json().catch(() => ({}))
  throw new OAuthConsentError(body.details ?? body.error ?? 'Something went wrong', response.status)
}

export const useOAuthAuthorizationRequest = (requestId: string | null, organizationId: string | undefined) =>
  useQuery<OAuthAuthorizationRequest, Error>({
    queryKey: ['oauthAuthorizationRequest', requestId, organizationId],
    queryFn: async () => readResponse<OAuthAuthorizationRequest>(await fetch(`/api/oauth/request?request_id=${encodeURIComponent(requestId ?? '')}`)),
    enabled: isOAuthRequestId(requestId) && !!organizationId,
    retry: false,
    staleTime: Infinity,
    placeholderData: undefined,
  })

type OAuthConsentInput = { requestID: string; approve: false } | { requestID: string; approve: true; kind: OauthGrantOAuthGrantKind; scopes: string[] }

type OAuthConsentReply = { redirectURL?: string }

export const useSubmitOAuthConsent = () =>
  useMutation<OAuthConsentReply, Error, OAuthConsentInput>({
    mutationFn: async (input) => readResponse<OAuthConsentReply>(await fetch('/api/oauth/consent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) })),
  })
