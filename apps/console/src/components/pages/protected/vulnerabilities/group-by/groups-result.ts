import { type VulnerabilitiesGroupByQuery } from '@repo/codegen/src/schema'
import { type TGroupBucket, type TUseGroupsResult } from '@/components/shared/crud-base/table/grouped-table'

type TGroupsQueryState = {
  data?: { vulnerabilitiesGroupBy: Pick<VulnerabilitiesGroupByQuery['vulnerabilitiesGroupBy'], 'totalCount' | 'pageInfo'> }
  isLoading: boolean
  isFetching: boolean
  isPlaceholderData: boolean
  error: unknown
}

export const toVulnerabilityGroupsResult = <TBucket extends TGroupBucket>(
  buckets: TBucket[],
  { data, isLoading, isFetching, isPlaceholderData, error }: TGroupsQueryState,
): TUseGroupsResult<TBucket> => ({
  buckets,
  paginationMeta: { totalCount: data?.vulnerabilitiesGroupBy.totalCount, pageInfo: data?.vulnerabilitiesGroupBy.pageInfo, isLoading: isFetching },
  isLoading,
  isPlaceholderData,
  error,
})
