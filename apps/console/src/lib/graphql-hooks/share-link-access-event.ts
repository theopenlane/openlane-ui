import { useQuery } from '@tanstack/react-query'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { type ShareLinkAccessEventsWithFilterQuery, type ShareLinkAccessEventsWithFilterQueryVariables } from '@repo/codegen/src/schema'

import { type TPagination } from '@theopenlane/ui/pagination-types'
import { GET_ALL_SHARE_LINK_ACCESS_EVENTS } from '@repo/codegen/query/share-link-access-event'

type GetAllShareLinkAccessEventsArgs = {
  where?: ShareLinkAccessEventsWithFilterQueryVariables['where']
  orderBy?: ShareLinkAccessEventsWithFilterQueryVariables['orderBy']
  pagination?: TPagination
  enabled?: boolean
}

export type ShareLinkAccessEventsNode = NonNullable<NonNullable<NonNullable<ShareLinkAccessEventsWithFilterQuery['shareLinkAccessEvents']>['edges']>[number]>['node']

export type ShareLinkAccessEventsNodeNonNull = NonNullable<ShareLinkAccessEventsNode>

export const useShareLinkAccessEventsWithFilter = ({ where, orderBy, pagination, enabled = true }: GetAllShareLinkAccessEventsArgs) => {
  const { client } = useGraphQLClient()
  const queryResult = useQuery<ShareLinkAccessEventsWithFilterQuery, unknown>({
    queryKey: ['shareLinkAccessEvents', where, orderBy, pagination?.page, pagination?.pageSize],
    queryFn: async (): Promise<ShareLinkAccessEventsWithFilterQuery> => {
      const result = await client.request<ShareLinkAccessEventsWithFilterQuery>(GET_ALL_SHARE_LINK_ACCESS_EVENTS, { where, orderBy, ...pagination?.query })
      return result
    },
    enabled,
  })

  const edges = queryResult.data?.shareLinkAccessEvents?.edges ?? []

  const shareLinkAccessEventsNodes: ShareLinkAccessEventsNodeNonNull[] = edges.filter((edge) => edge != null).map((edge) => edge?.node as ShareLinkAccessEventsNodeNonNull)

  return { ...queryResult, shareLinkAccessEventsNodes }
}
