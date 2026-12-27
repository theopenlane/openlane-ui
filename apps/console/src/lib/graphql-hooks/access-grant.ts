import { useMemo } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { getNodes } from '@/lib/graphql-hooks/connection'
import {
  type ApproveAccessGrantMutation,
  type ApproveAccessGrantMutationVariables,
  type GetAccessGrantsQuery,
  type GetAccessGrantsQueryVariables,
  type RevokeAccessGrantMutation,
  type RevokeAccessGrantMutationVariables,
  type UpdateAccessGrantMutation,
  type UpdateAccessGrantMutationVariables,
} from '@repo/codegen/src/schema'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { APPROVE_ACCESS_GRANT, GET_ACCESS_GRANTS, REVOKE_ACCESS_GRANT, UPDATE_ACCESS_GRANT } from '@repo/codegen/query/access-grant'

export type AccessGrantNode = NonNullable<NonNullable<NonNullable<GetAccessGrantsQuery['accessGrants']['edges']>[number]>['node']>

type UseGetAccessGrantsArgs = {
  where?: GetAccessGrantsQueryVariables['where']
  orderBy?: GetAccessGrantsQueryVariables['orderBy']
  pagination?: TPagination | null
  enabled?: boolean
}

export const useGetAccessGrants = ({ where, orderBy, pagination, enabled = true }: UseGetAccessGrantsArgs) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetAccessGrantsQuery>({
    queryKey: ['trustCenter', 'accessGrants', where, orderBy, pagination?.page, pagination?.pageSize],
    queryFn: () =>
      client.request<GetAccessGrantsQuery, GetAccessGrantsQueryVariables>(GET_ACCESS_GRANTS, {
        where,
        orderBy,
        ...pagination?.query,
      }),
    enabled,
  })

  const grants = useMemo<AccessGrantNode[]>(() => getNodes(queryResult.data?.accessGrants), [queryResult.data])
  const paginationMeta = {
    totalCount: queryResult.data?.accessGrants?.totalCount ?? 0,
    pageInfo: queryResult.data?.accessGrants?.pageInfo ?? {},
    isLoading: queryResult.isLoading || queryResult.isPlaceholderData,
  }

  return {
    ...queryResult,
    grants,
    paginationMeta,
  }
}

export const useApproveAccessGrant = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<ApproveAccessGrantMutation, unknown, ApproveAccessGrantMutationVariables>({
    mutationFn: async (variables) => client.request(APPROVE_ACCESS_GRANT, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trustCenter', 'accessGrants'] })
    },
  })
}

export const useRevokeAccessGrant = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<RevokeAccessGrantMutation, unknown, RevokeAccessGrantMutationVariables>({
    mutationFn: async (variables) => client.request(REVOKE_ACCESS_GRANT, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trustCenter', 'accessGrants'] })
    },
  })
}

export const useUpdateAccessGrant = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateAccessGrantMutation, unknown, UpdateAccessGrantMutationVariables>({
    mutationFn: async (variables) => client.request(UPDATE_ACCESS_GRANT, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trustCenter', 'accessGrants'] })
    },
  })
}
