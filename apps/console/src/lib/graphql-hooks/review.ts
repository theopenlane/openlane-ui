import { useMemo } from 'react'
import { chunk } from '@/utils/async'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { fetchAllConnectionNodes } from '@/lib/graphql-hooks/fetch-all-connection-nodes'
import { MAX_CONNECTION_RESULTS } from '@/constants/pagination'
import { useModuleGatedQuery } from '@/lib/graphql-hooks/use-module-gated-query'
import { type InvalidateQueryFilters, type QueryClient, useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { isRecord } from '@/utils/type-guards'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import {
  type ReviewsWithFilterQuery,
  type ReviewsWithFilterQueryVariables,
  type CreateReviewMutation,
  type CreateReviewMutationVariables,
  type UpdateReviewMutation,
  type UpdateReviewMutationVariables,
  type UpdateBulkReviewMutation,
  type UpdateBulkReviewMutationVariables,
  type DeleteBulkReviewMutation,
  type DeleteBulkReviewMutationVariables,
  type ReviewQuery,
  type GetReviewAssociationsQueryVariables,
  type ReviewQueryVariables,
  type GetReviewAssociationsQuery,
  type GetReviewFilesPaginatedQuery,
  type GetReviewFileIdsQuery,
  type GetReviewFileIdsQueryVariables,
  type GetProgramReviewStatsQuery,
  type FileOrder,
  type InputMaybe,
  type ReviewActivityQuery,
  type ReviewActivityQueryVariables,
  type GetReviewCompletionStatesQuery,
  type GetReviewCompletionStatesQueryVariables,
  type GetReviewFollowUpsQuery,
  type GetReviewFollowUpsQueryVariables,
  type GetReviewCommentsQuery,
  type GetReviewCommentsQueryVariables,
  type UpdateReviewCommentMutation,
  type UpdateReviewCommentMutationVariables,
} from '@repo/codegen/src/schema'
import { useEntityComments } from '@/lib/graphql-hooks/entity-comments'

import { fetchGraphQLWithUpload } from '@/lib/fetchGraphql'
import { useModuleAccess } from '@/lib/subscription-plan/hooks/use-module-access'
import { invalidateCreateEdgeTargets, invalidateEdgeUpdateTargets } from '@/components/shared/object-association/object-association-config'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import {
  GET_ALL_REVIEWS,
  CREATE_REVIEW,
  UPDATE_REVIEW,
  BULK_DELETE_REVIEW,
  REVIEW,
  CREATE_CSV_BULK_REVIEW,
  BULK_EDIT_REVIEW,
  GET_REVIEW_ASSOCIATIONS,
  GET_REVIEW_FILES_PAGINATED,
  GET_REVIEW_FILE_IDS,
  GET_PROGRAM_REVIEW_STATS,
  GET_REVIEW_ACTIVITY,
  GET_REVIEW_FOLLOW_UPS,
  GET_REVIEW_COMPLETION_STATES,
  GET_REVIEW_COMMENTS,
  UPDATE_REVIEW_COMMENT,
} from '@repo/codegen/query/review'

type GetAllReviewsArgs = {
  where?: ReviewsWithFilterQueryVariables['where']
  orderBy?: ReviewsWithFilterQueryVariables['orderBy']
  pagination?: TPagination
  enabled?: boolean
  withLatestComment?: boolean
}

export type ReviewsNode = NonNullable<NonNullable<NonNullable<ReviewsWithFilterQuery['reviews']>['edges']>[number]>['node']

export type ReviewsNodeNonNull = NonNullable<ReviewsNode>

export type ReviewDetailNode = NonNullable<ReviewQuery['review']>

export const useReviewsWithFilter = ({ where, orderBy, pagination, enabled = true, withLatestComment = false }: GetAllReviewsArgs) => {
  const { client } = useGraphQLClient()
  const queryResult = useQuery<ReviewsWithFilterQuery, unknown>({
    queryKey: ['reviews', where, orderBy, pagination?.page, pagination?.pageSize, { withLatestComment }],
    queryFn: async (): Promise<ReviewsWithFilterQuery> => {
      const result = await client.request<ReviewsWithFilterQuery>(GET_ALL_REVIEWS, { where, orderBy, withLatestComment, ...pagination?.query })
      return result
    },
    enabled,
  })

  const edges = queryResult.data?.reviews?.edges ?? []

  const reviewsNodes: ReviewsNodeNonNull[] = edges.filter((edge) => edge != null).map((edge) => edge?.node as ReviewsNodeNonNull)

  return { ...queryResult, reviewsNodes }
}

type ProgramReviewStats = {
  completed: number
  inProgress: number
}

export const useProgramReviewStats = (programId: string | undefined) => {
  const { client } = useGraphQLClient()

  return useQuery<ProgramReviewStats>({
    queryKey: ['reviews', 'program-stats', programId],
    queryFn: async () => {
      const data = await client.request<GetProgramReviewStatsQuery>(GET_PROGRAM_REVIEW_STATS, { programId })

      return {
        completed: data.completed.totalCount,
        inProgress: data.inProgress.totalCount,
      }
    },
    enabled: !!programId,
  })
}

export const useCreateReview = () => {
  const { queryClient } = useGraphQLClient()
  return useMutation<CreateReviewMutation, unknown, CreateReviewMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: CREATE_REVIEW, variables }),
    onSuccess: (_, { input }) => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] })
      invalidateCreateEdgeTargets(input, queryClient)
    },
  })
}

const REVIEW_COMMENTS_KEY = 'reviewComments'

const invalidateReviewFileQueries = (queryClient: QueryClient) => {
  queryClient.invalidateQueries({ queryKey: ['reviewFiles'] })
  queryClient.invalidateQueries({ queryKey: ['getFiles'] })
}

export const useUpdateReview = () => {
  const { client } = useGraphQLClient()
  const queryClient = useQueryClient()
  return useMutation<UpdateReviewMutation, unknown, UpdateReviewMutationVariables>({
    mutationFn: async (variables) => client.request(UPDATE_REVIEW, variables),
    onSuccess: (_, { updateReviewId, input }) => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] })
      if (input.removeFileIDs?.length) {
        invalidateReviewFileQueries(queryClient)
      }
      if (input.addComment) {
        queryClient.invalidateQueries({ queryKey: [REVIEW_COMMENTS_KEY, updateReviewId] })
      }
      invalidateEdgeUpdateTargets(input, queryClient)
    },
  })
}

export const useUploadReviewFiles = () => {
  const { queryClient } = useGraphQLClient()
  return useMutation<UpdateReviewMutation, unknown, UpdateReviewMutationVariables>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: UPDATE_REVIEW, variables }),
    onSuccess: (_, { input }) => {
      invalidateReviewFileQueries(queryClient)
      queryClient.invalidateQueries({ queryKey: ['reviews'] })
      invalidateEdgeUpdateTargets(input, queryClient)
    },
  })
}

export const useBulkDeleteReview = () => {
  const { client, queryClient } = useGraphQLClient()
  return useMutation<DeleteBulkReviewMutation, unknown, DeleteBulkReviewMutationVariables>({
    mutationFn: async (variables) => client.request(BULK_DELETE_REVIEW, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] })
    },
  })
}

export const useBulkEditReview = () => {
  const { client, queryClient } = useGraphQLClient()
  return useMutation<UpdateBulkReviewMutation, unknown, UpdateBulkReviewMutationVariables>({
    mutationFn: async (variables) => client.request(BULK_EDIT_REVIEW, variables),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] })
    },
  })
}

export const useReview = (reviewId?: ReviewQueryVariables['reviewId']) => {
  const { client } = useGraphQLClient()
  return useQuery<ReviewQuery, unknown>({
    queryKey: ['reviews', reviewId],
    queryFn: async (): Promise<ReviewQuery> => {
      const result = await client.request(REVIEW, { reviewId })
      return result as ReviewQuery
    },
    enabled: !!reviewId,
  })
}

export const useCreateBulkCSVReview = () => {
  const { queryClient } = useGraphQLClient()
  return useMutation<unknown, unknown, { input: File }>({
    mutationFn: async (variables) => fetchGraphQLWithUpload({ query: CREATE_CSV_BULK_REVIEW, variables }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] })
    },
  })
}

export const useGetReviewAssociations = (reviewId?: string) => {
  const { client } = useGraphQLClient()
  const { hasObjectType, isLoading: isAccessLoading } = useModuleAccess()
  const includes = {
    withPlatforms: hasObjectType(ObjectTypes.PLATFORM),
    withSystemDetails: hasObjectType(ObjectTypes.SYSTEM_DETAIL),
  }

  return useQuery<GetReviewAssociationsQuery, unknown>({
    queryKey: ['reviews', reviewId, 'associations', includes],
    queryFn: async () => client.request<GetReviewAssociationsQuery, GetReviewAssociationsQueryVariables>(GET_REVIEW_ASSOCIATIONS, { reviewId: reviewId as string, ...includes }),
    enabled: !!reviewId && !isAccessLoading,
  })
}

type ReviewFilesPaginationArgs = {
  reviewId?: string | null
  orderBy?: InputMaybe<Array<FileOrder> | FileOrder>
  pagination?: TPagination
}

export const useGetReviewFilesPaginated = ({ reviewId, orderBy, pagination }: ReviewFilesPaginationArgs) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetReviewFilesPaginatedQuery, unknown>({
    queryKey: ['reviewFiles', reviewId, orderBy, pagination?.page, pagination?.pageSize],
    queryFn: async () =>
      client.request(GET_REVIEW_FILES_PAGINATED, {
        reviewId,
        orderBy,
        ...pagination?.query,
      }),
    enabled: !!reviewId,
  })

  const review = queryResult.data?.review
  const files = review?.files?.edges?.map((edge) => edge?.node) ?? []
  const pageInfo = review?.files?.pageInfo
  const totalCount = review?.files?.totalCount

  return {
    ...queryResult,
    files,
    pageInfo,
    totalCount,
  }
}

const useReviewFileIdsQueryOptions = (reviewId: string) => {
  const { client } = useGraphQLClient()

  return {
    queryKey: ['reviewFiles', reviewId, 'ids'],
    queryFn: async () => {
      const files = await fetchAllConnectionNodes(async (after) => {
        const { review } = await client.request<GetReviewFileIdsQuery, GetReviewFileIdsQueryVariables>(GET_REVIEW_FILE_IDS, { reviewId, first: MAX_CONNECTION_RESULTS, after })
        return review.files
      })
      return files.map((file) => file.id)
    },
  }
}

export const useReviewFileIds = (reviewId: string) => {
  const options = useReviewFileIdsQueryOptions(reviewId)
  return useQuery({ ...options, placeholderData: undefined })
}

export const useFilterUnlinkedReviewFiles = (reviewId: string) => {
  const queryClient = useQueryClient()
  const options = useReviewFileIdsQueryOptions(reviewId)

  return async (fileIds: string[]): Promise<string[]> => {
    if (fileIds.length === 0) return fileIds
    const linked = new Set(await queryClient.fetchQuery({ ...options, staleTime: 0 }))
    return fileIds.filter((id) => !linked.has(id))
  }
}

export const useReviewActivity = ({ enabled, ...variables }: ReviewActivityQueryVariables & { enabled?: boolean }) => {
  const { client } = useGraphQLClient()
  const { data, isLoading } = useModuleGatedQuery({
    objectType: ObjectTypes.REVIEW,
    queryKey: ['reviews', 'activity', variables],
    queryFn: () => client.request<ReviewActivityQuery, ReviewActivityQueryVariables>(GET_REVIEW_ACTIVITY, variables),
    enabled,
  })
  const reviews = useMemo(() => getNodes(data?.reviews), [data])

  return { reviews, totalCount: data?.reviews?.totalCount ?? 0, isLoading }
}

export type ReviewFollowUpNode = NonNullable<NonNullable<NonNullable<GetReviewFollowUpsQuery['review']['tasks']['edges']>[number]>['node']>

export const useLoadReviewCompletionStates = () => {
  const { client } = useGraphQLClient()

  return async (ids: string[]) => {
    const pages = await Promise.all(
      chunk(ids, MAX_CONNECTION_RESULTS).map((page) =>
        client.request<GetReviewCompletionStatesQuery, GetReviewCompletionStatesQueryVariables>(GET_REVIEW_COMPLETION_STATES, { ids: page, first: MAX_CONNECTION_RESULTS }),
      ),
    )
    return pages.flatMap(({ reviews }) => getNodes(reviews))
  }
}

export const useReviewFollowUps = (reviewId: string | null | undefined) => {
  const { client } = useGraphQLClient()
  const queryResult = useQuery<GetReviewFollowUpsQuery>({
    queryKey: ['tasks', 'reviewFollowUps', reviewId],
    queryFn: () => client.request<GetReviewFollowUpsQuery, GetReviewFollowUpsQueryVariables>(GET_REVIEW_FOLLOW_UPS, { reviewId: reviewId as string }),
    enabled: !!reviewId,
  })
  const followUps = useMemo(() => getNodes(queryResult.data?.review?.tasks), [queryResult.data])

  return { ...queryResult, followUps, totalCount: queryResult.data?.review?.tasks?.totalCount ?? 0 }
}

const REVIEW_LISTS_WITH_LATEST_COMMENT: InvalidateQueryFilters = {
  queryKey: ['reviews'],
  predicate: ({ queryKey }) => {
    return queryKey.some((part) => isRecord(part) && part.withLatestComment === true)
  },
}

export const useReviewComments = (reviewId: string | null | undefined) =>
  useEntityComments({
    queryKeyPrefix: REVIEW_COMMENTS_KEY,
    relatedQueries: REVIEW_LISTS_WITH_LATEST_COMMENT,
    entityId: reviewId,
    fetchComments: async (client, id) => (await client.request<GetReviewCommentsQuery, GetReviewCommentsQueryVariables>(GET_REVIEW_COMMENTS, { reviewId: id })).review.comments,
    addComment: async (client, id, text) => {
      await client.request<UpdateReviewMutation, UpdateReviewMutationVariables>(UPDATE_REVIEW, { updateReviewId: id, input: { addComment: { text } } })
    },
    editComment: (client, commentId, text) =>
      client.request<UpdateReviewCommentMutation, UpdateReviewCommentMutationVariables>(UPDATE_REVIEW_COMMENT, { updateReviewCommentId: commentId, input: { text } }),
  })
