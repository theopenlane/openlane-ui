import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import {
  OauthGrantOAuthGrantKind,
  type OauthGrantsWithFilterQuery,
  type OauthGrantWhereInput,
  type OauthGrantsWithFilterQueryVariables,
  type UpdateOauthGrantMutation,
  type UpdateOauthGrantMutationVariables,
  type DeleteOauthGrantMutation,
  type DeleteOauthGrantMutationVariables,
} from '@repo/codegen/src/schema'

import { type TPagination } from '@theopenlane/ui/pagination-types'
import { GET_ALL_OAUTH_GRANTS, UPDATE_OAUTH_GRANT, DELETE_OAUTH_GRANT } from '@repo/codegen/query/oauth-grant'
import { getNodes } from '@/lib/graphql-hooks/connection'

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

type TPersonalGrantMatch = { [K in 'clientID' | 'userID' | 'ownerID']-?: NonNullable<OauthGrantWhereInput[K]> }

export const useFetchActivePersonalOauthGrant = () => {
  const { client } = useGraphQLClient()

  return async (match: TPersonalGrantMatch): Promise<OauthGrantsNodeNonNull | undefined> => {
    const variables: OauthGrantsWithFilterQueryVariables = {
      where: { ...match, kind: OauthGrantOAuthGrantKind.USER, isActive: true },
      first: 1,
    }
    const result = await client.request<OauthGrantsWithFilterQuery>(GET_ALL_OAUTH_GRANTS, variables)
    return getNodes(result.oauthGrants)[0]
  }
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
