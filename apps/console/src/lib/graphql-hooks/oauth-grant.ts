import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import {
  type OauthGrantsWithFilterQuery,
  type OauthGrantsWithFilterQueryVariables,
  type UpdateOauthGrantMutation,
  type UpdateOauthGrantMutationVariables,
  type DeleteOauthGrantMutation,
  type DeleteOauthGrantMutationVariables,
} from '@repo/codegen/src/schema'

import { type TPagination } from '@repo/ui/pagination-types'
import { GET_ALL_OAUTH_GRANTS, UPDATE_OAUTH_GRANT, DELETE_OAUTH_GRANT } from '@repo/codegen/query/oauth-grant'

type GetAllOauthGrantsArgs = {
  where?: OauthGrantsWithFilterQueryVariables['where']
  orderBy?: OauthGrantsWithFilterQueryVariables['orderBy']
  pagination?: TPagination
  enabled?: boolean
}

export type OauthGrantsNode = NonNullable<NonNullable<NonNullable<OauthGrantsWithFilterQuery['oauthGrants']>['edges']>[number]>['node']

export type OauthGrantsNodeNonNull = NonNullable<OauthGrantsNode>

export const useOauthGrantsWithFilter = ({ where, orderBy, pagination, enabled = true }: GetAllOauthGrantsArgs) => {
  const { client } = useGraphQLClient()
  const queryResult = useQuery<OauthGrantsWithFilterQuery, unknown>({
    queryKey: ['oauthGrants', where, orderBy, pagination?.page, pagination?.pageSize],
    queryFn: async (): Promise<OauthGrantsWithFilterQuery> => {
      const result = await client.request<OauthGrantsWithFilterQuery>(GET_ALL_OAUTH_GRANTS, { where, orderBy, ...pagination?.query })
      return result
    },
    enabled,
  })

  const edges = queryResult.data?.oauthGrants?.edges ?? []

  const oauthGrantsNodes: OauthGrantsNodeNonNull[] = edges.filter((edge) => edge != null).map((edge) => edge?.node as OauthGrantsNodeNonNull)

  return { ...queryResult, oauthGrantsNodes }
}

export const useUpdateOauthGrant = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<UpdateOauthGrantMutation, unknown, UpdateOauthGrantMutationVariables>({
    mutationFn: async (variables) => client.request(UPDATE_OAUTH_GRANT, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['oauthGrants'] })
    },
  })
}

export const useDeleteOauthGrant = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<DeleteOauthGrantMutation, unknown, DeleteOauthGrantMutationVariables>({
    mutationFn: async (variables) => client.request(DELETE_OAUTH_GRANT, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['oauthGrants'] })
    },
  })
}
