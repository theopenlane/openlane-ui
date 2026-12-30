import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { type GetAccessEventsQuery, type GetAccessEventsQueryVariables } from '@repo/codegen/src/schema'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { GET_ACCESS_EVENTS } from '@repo/codegen/query/access-event'

export type AccessEventNode = NonNullable<NonNullable<NonNullable<GetAccessEventsQuery['accessEvents']['edges']>[number]>['node']>

type UseGetAccessEventsArgs = {
  where?: GetAccessEventsQueryVariables['where']
  orderBy?: GetAccessEventsQueryVariables['orderBy']
  pagination?: TPagination | null
  enabled?: boolean
}

export const useGetAccessEvents = ({ where, orderBy, pagination, enabled = true }: UseGetAccessEventsArgs) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetAccessEventsQuery>({
    queryKey: ['trustCenter', 'accessEvents', where, orderBy, pagination?.page, pagination?.pageSize],
    queryFn: () =>
      client.request<GetAccessEventsQuery, GetAccessEventsQueryVariables>(GET_ACCESS_EVENTS, {
        where,
        orderBy,
        ...pagination?.query,
      }),
    enabled,
  })

  const events = useMemo<AccessEventNode[]>(() => getNodes(queryResult.data?.accessEvents), [queryResult.data])
  const paginationMeta = {
    totalCount: queryResult.data?.accessEvents?.totalCount ?? 0,
    pageInfo: queryResult.data?.accessEvents?.pageInfo ?? {},
    isLoading: queryResult.isLoading || queryResult.isPlaceholderData,
  }

  return {
    ...queryResult,
    events,
    paginationMeta,
  }
}
