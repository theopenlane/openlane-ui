import { useCallback, useMemo } from 'react'
import { useQueries, type UseQueryResult } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import { MAX_CONNECTION_RESULTS } from '@/constants/pagination'
import { chunk } from '@/utils/async'
import { type TAssociationItem } from './association-items'
import { extractTableRows, OBJECT_QUERY_CONFIG, type ObjectTypeObjects, type QueryResponse } from './object-association-config'
import { associationRowsByIdsQuery } from './use-association-rows'

export type TAssociationItemStatus = 'ready' | 'loading' | 'unavailable'

export type TResolvedAssociationItem = TAssociationItem & { status: TAssociationItemStatus }

type TItemsRequest = {
  objectType: ObjectTypeObjects
  ids: readonly string[]
}

const resolveStatus = (found: boolean, result: UseQueryResult<QueryResponse> | undefined): TAssociationItemStatus => {
  if (found) return 'ready'
  return !result || result.isPending || result.isPlaceholderData ? 'loading' : 'unavailable'
}

export const useAssociationItems = (selection: Partial<Record<string, readonly string[]>>, objectTypes: readonly ObjectTypeObjects[]) => {
  const { client } = useGraphQLClient()
  const { data: session } = useSession()
  const currentOrg = session?.user.activeOrganizationId

  const requests = useMemo(
    () => objectTypes.flatMap((objectType): TItemsRequest[] => chunk(selection[OBJECT_QUERY_CONFIG[objectType].inputName] ?? [], MAX_CONNECTION_RESULTS).map((ids) => ({ objectType, ids }))),
    [objectTypes, selection],
  )

  const combine = useCallback(
    (results: UseQueryResult<QueryResponse>[]) => ({
      items: requests.flatMap(({ objectType, ids }, index): TResolvedAssociationItem[] => {
        const { responseObjectKey, inputName, sectionKey } = OBJECT_QUERY_CONFIG[objectType]
        const rows = new Map(extractTableRows(responseObjectKey, results[index]?.data, inputName).map((row) => [row.id, row]))
        return ids.map((id) => {
          const row = rows.get(id)
          return { id, kind: sectionKey, name: row?.name ?? '', parentControlId: row?.parentControlId ?? undefined, status: resolveStatus(!!row, results[index]) }
        })
      }),
      isLoading: results.some((result) => result.isPending),
    }),
    [requests],
  )

  return useQueries({
    queries: requests.map(({ objectType, ids }) => ({
      ...associationRowsByIdsQuery({ client, objectType, ids, currentOrg }),
      enabled: !!currentOrg,
    })),
    combine,
  })
}
