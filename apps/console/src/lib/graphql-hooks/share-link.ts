import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import {
  type ShareLinksWithFilterQuery,
  type ShareLinksWithFilterQueryVariables,
  type CreateShareLinkMutation,
  type CreateShareLinkMutationVariables,
  type UpdateShareLinkMutation,
  type UpdateShareLinkMutationVariables,
  type DeleteShareLinkMutation,
  type DeleteShareLinkMutationVariables,
  type ShareLinkQuery,
  type ShareLinkQueryVariables,
} from '@repo/codegen/src/schema'

import { type TPagination } from '@theopenlane/ui/pagination-types'
import { GET_ALL_SHARE_LINKS, CREATE_SHARE_LINK, UPDATE_SHARE_LINK, DELETE_SHARE_LINK, SHARE_LINK } from '@repo/codegen/query/share-link'

type GetAllShareLinksArgs = {
  where?: ShareLinksWithFilterQueryVariables['where']
  orderBy?: ShareLinksWithFilterQueryVariables['orderBy']
  pagination?: TPagination
  enabled?: boolean
}

export type ShareLinksNode = NonNullable<NonNullable<NonNullable<ShareLinksWithFilterQuery['shareLinks']>['edges']>[number]>['node']

export type ShareLinksNodeNonNull = NonNullable<ShareLinksNode>

export const useShareLinksWithFilter = ({ where, orderBy, pagination, enabled = true }: GetAllShareLinksArgs) => {
  const { client } = useGraphQLClient()
  const queryResult = useQuery<ShareLinksWithFilterQuery, unknown>({
    queryKey: ['shareLinks', where, orderBy, pagination?.page, pagination?.pageSize],
    queryFn: async (): Promise<ShareLinksWithFilterQuery> => {
      const result = await client.request<ShareLinksWithFilterQuery>(GET_ALL_SHARE_LINKS, { where, orderBy, ...pagination?.query })
      return result
    },
    enabled,
  })

  const edges = queryResult.data?.shareLinks?.edges ?? []

  const shareLinksNodes: ShareLinksNodeNonNull[] = edges.filter((edge) => edge != null).map((edge) => edge?.node as ShareLinksNodeNonNull)

  return { ...queryResult, shareLinksNodes }
}

export const useCreateShareLink = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<CreateShareLinkMutation, unknown, CreateShareLinkMutationVariables>({
    mutationFn: async (variables) => client.request(CREATE_SHARE_LINK, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shareLinks'] })
    },
  })
}

export const useUpdateShareLink = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<UpdateShareLinkMutation, unknown, UpdateShareLinkMutationVariables>({
    mutationFn: async (variables) => client.request(UPDATE_SHARE_LINK, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shareLinks'] })
    },
  })
}

export const useDeleteShareLink = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<DeleteShareLinkMutation, unknown, DeleteShareLinkMutationVariables>({
    mutationFn: async (variables) => client.request(DELETE_SHARE_LINK, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shareLinks'] })
    },
  })
}

export const useShareLink = (shareLinkId?: ShareLinkQueryVariables['shareLinkId']) => {
  const { client } = useGraphQLClient()
  return useQuery<ShareLinkQuery, unknown>({
    queryKey: ['shareLinks', shareLinkId],
    queryFn: async (): Promise<ShareLinkQuery> => {
      const result = await client.request(SHARE_LINK, { shareLinkId })
      return result as ShareLinkQuery
    },
    enabled: !!shareLinkId,
  })
}
