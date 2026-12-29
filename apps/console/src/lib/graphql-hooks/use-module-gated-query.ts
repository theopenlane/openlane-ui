import { type QueryKey, type UseQueryOptions, useQuery } from '@tanstack/react-query'
import { type ObjectTypes } from '@repo/codegen/src/type-names'
import { useObjectTypeAccess } from '@/lib/subscription-plan/hooks/use-module-access'

type TModuleGatedQueryArgs<TData> = Pick<UseQueryOptions<TData>, 'staleTime' | 'refetchOnWindowFocus'> & {
  objectType: ObjectTypes
  queryKey: QueryKey
  queryFn: () => Promise<TData>
  enabled?: boolean
}

export const useModuleGatedQuery = <TData>({ objectType, queryKey, queryFn, enabled = true, staleTime, refetchOnWindowFocus }: TModuleGatedQueryArgs<TData>) => {
  const { hasAccess, isLoading: isAccessLoading } = useObjectTypeAccess(objectType)
  const isEnabled = enabled && hasAccess
  const queryResult = useQuery({ queryKey, queryFn, enabled: isEnabled, ...(staleTime === undefined ? {} : { staleTime }), ...(refetchOnWindowFocus === undefined ? {} : { refetchOnWindowFocus }) })
  const hasFreshData = isEnabled && !queryResult.isPlaceholderData

  return {
    data: hasFreshData ? queryResult.data : undefined,
    hasAccess,
    isError: isEnabled && queryResult.isError,
    error: isEnabled ? queryResult.error : null,
    isLoading: enabled && (isAccessLoading || (hasAccess && (queryResult.isPending || queryResult.isPlaceholderData))),
  }
}
