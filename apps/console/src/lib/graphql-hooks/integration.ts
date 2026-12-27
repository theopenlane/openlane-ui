import { useMemo } from 'react'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import {
  type DeleteIntegrationMutation,
  type DeleteIntegrationMutationVariables,
  type GetDirectorySyncIntegrationsQuery,
  type GetDirectorySyncIntegrationsQueryVariables,
  type GetIntegrationsQuery,
  type IntegrationWhereInput,
} from '@repo/codegen/src/schema'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { useMutation, useQuery } from '@tanstack/react-query'
import { DELETE_INTEGRATION, GET_DIRECTORY_SYNC_INTEGRATIONS, GET_INTEGRATIONS } from '@repo/codegen/query/integration'

type UseGetIntegrationsProps = {
  where?: IntegrationWhereInput
}

export const useGetIntegrations = ({ where }: UseGetIntegrationsProps) => {
  const { client } = useGraphQLClient()

  return useQuery({
    queryKey: ['integrations', where],
    queryFn: async () => client.request<GetIntegrationsQuery>(GET_INTEGRATIONS, { where }),
  })
}

export const useDisconnectIntegration = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      return client.request<DeleteIntegrationMutation, DeleteIntegrationMutationVariables>(DELETE_INTEGRATION, { deleteIntegrationId: id })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations'] })
    },
  })
}

export type TDirectorySyncIntegration = NonNullable<NonNullable<NonNullable<GetDirectorySyncIntegrationsQuery['integrations']['edges']>[number]>['node']>

export const useDirectorySyncIntegrations = (integrationIds: string[], enabled: boolean) => {
  const { client } = useGraphQLClient()
  const queryResult = useQuery({
    queryKey: ['integrations', 'directorySync', integrationIds],
    queryFn: async () => client.request<GetDirectorySyncIntegrationsQuery, GetDirectorySyncIntegrationsQueryVariables>(GET_DIRECTORY_SYNC_INTEGRATIONS, { where: { idIn: integrationIds } }),
    enabled: enabled && integrationIds.length > 0,
    placeholderData: undefined,
  })
  const integrations = useMemo(() => getNodes(queryResult.data?.integrations), [queryResult.data?.integrations])

  return { ...queryResult, integrations }
}
