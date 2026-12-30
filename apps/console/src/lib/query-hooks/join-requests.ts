import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { reportSSORequirementFromResponse } from '@/lib/auth/utils/session-status'

interface JoinableOrganization {
  id: string
  display_name: string
  requested: boolean
}

interface JoinableOrganizationsResponse {
  organizations?: JoinableOrganization[]
  needs_login?: boolean
}

interface JoinRequestResponse {
  needs_login?: boolean
}

type ErrorBody = { error?: string; details?: string }

const JOINABLE_ORGANIZATIONS_QUERY_KEY = ['joinableOrganizations']

const readResponse = async <T>(response: Response, fallback: string): Promise<T> => {
  if (response.ok) return response.json() as Promise<T>

  await reportSSORequirementFromResponse(response)

  const body: ErrorBody = await response.json().catch(() => ({}))
  throw new Error(body.details ?? body.error ?? fallback)
}

export const useJoinableOrganizations = () =>
  useQuery<JoinableOrganizationsResponse, Error>({
    queryKey: JOINABLE_ORGANIZATIONS_QUERY_KEY,
    queryFn: async () => readResponse<JoinableOrganizationsResponse>(await fetch('/api/join-requests/organizations'), 'Failed to load organizations you can ask to join'),
  })

export const useRequestToJoin = () => {
  const queryClient = useQueryClient()

  return useMutation<JoinRequestResponse, Error, string>({
    mutationFn: async (organizationId) =>
      readResponse<JoinRequestResponse>(
        await fetch('/api/join-requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ organization_id: organizationId }) }),
        'We could not send your request to join. Please try again.',
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: JOINABLE_ORGANIZATIONS_QUERY_KEY }),
  })
}
