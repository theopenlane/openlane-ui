import { useSession } from 'next-auth/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isImpersonation } from '@/lib/authz/utils'
import { reportSSORequirementFromResponse } from '@/lib/auth/utils/session-status'

interface JoinableOrganization {
  id: string
  display_name: string
  requested: boolean
}

export interface JoinableOrganizationsResponse {
  organizations?: JoinableOrganization[]
  needs_login?: boolean
}

interface JoinRequestResponse {
  needs_login?: boolean
}

type ErrorBody = { error?: string; details?: string }

const JOINABLE_ORGANIZATIONS_QUERY_KEY = ['joinableOrganizations']

export const hasJoinableOrganizations = (joinable: JoinableOrganizationsResponse | undefined): boolean => !!joinable?.needs_login || (joinable?.organizations ?? []).length > 0

const readResponse = async <T>(response: Response, fallback: string): Promise<T> => {
  if (response.ok) return response.json() as Promise<T>

  await reportSSORequirementFromResponse(response)

  const body: ErrorBody = await response.json().catch(() => ({}))
  throw new Error(body.details ?? body.error ?? fallback)
}

type UseJoinableOrganizationsArgs = {
  refetchOnWindowFocus?: 'always' | false
}

export const useJoinableOrganizations = ({ refetchOnWindowFocus = false }: UseJoinableOrganizationsArgs = {}) => {
  const { data: session } = useSession()

  const isEnabled = !!session && !isImpersonation(session)

  const query = useQuery<JoinableOrganizationsResponse, Error>({
    queryKey: JOINABLE_ORGANIZATIONS_QUERY_KEY,
    enabled: isEnabled,
    retry: 1,
    refetchOnWindowFocus,
    queryFn: async () => readResponse<JoinableOrganizationsResponse>(await fetch('/api/join-requests/organizations'), 'Failed to load organizations you can ask to join'),
  })

  return { ...query, isLoadingJoinable: isEnabled && query.isPending }
}

export const useRequestToJoin = () => {
  const queryClient = useQueryClient()

  return useMutation<JoinRequestResponse, Error, string>({
    mutationFn: async (organizationId) =>
      readResponse<JoinRequestResponse>(
        await fetch('/api/join-requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ organization_id: organizationId }) }),
        'We could not send your request to join. Please try again.',
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: JOINABLE_ORGANIZATIONS_QUERY_KEY }),
  })
}
