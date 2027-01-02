import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useModuleGatedQuery } from '@/lib/graphql-hooks/use-module-gated-query'
import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import {
  CREATE_CUSTOM_DOMAIN,
  SETUP_TRUST_CENTER_DOMAINS,
  DELETE_CUSTOM_DOMAIN,
  GET_ALL_TRUST_CENTERS,
  GET_ALL_TRUST_CENTER_LAST_UPDATED,
  GET_ALL_TRUST_CENTER_POSTS,
  GET_TRUST_CENTER_PREVIEW_DOMAIN,
  UPDATE_TRUST_CENTER,
  UPDATE_TRUST_CENTER_POST,
  UPDATE_TRUST_CENTER_SETTING,
  UPDATE_TRUST_CENTER_WATERMARK_CONFIG,
  VALIDATE_CUSTOM_DOMAIN,
  GET_TRUST_CENTER_DASHBOARD,
} from '@repo/codegen/query/trust-center'
import {
  type CreateCustomDomainMutation,
  type CreateCustomDomainMutationVariables,
  type SetupTrustCenterDomainsMutation,
  type SetupTrustCenterDomainsMutationVariables,
  type GetTrustCenterPostsQuery,
  type GetTrustCenterPostsQueryVariables,
  type GetTrustCenterPreviewDomainQuery,
  type GetTrustCenterQuery,
  type TrustCenterTrustCenterPreviewStatus,
  type TrustCenterLastUpdatedQuery,
  type TrustCenterLastUpdatedQueryVariables,
  type UpdateTrustCenterMutation,
  type UpdateTrustCenterMutationVariables,
  type UpdateTrustCenterPostMutation,
  type UpdateTrustCenterPostMutationVariables,
  type UpdateTrustCenterSettingMutation,
  type UpdateTrustCenterSettingMutationVariables,
  type UpdateTrustCenterWatermarkConfigMutation,
  type UpdateTrustCenterWatermarkConfigMutationVariables,
  type GetTrustCenterDashboardQuery,
} from '@repo/codegen/src/schema'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useEffect } from 'react'
import { fetchGraphQLWithUpload } from '../fetchGraphql'

export const TRUST_CENTER_QUERY_KEY = ['trustCenter'] as const

type TUseGetTrustCenterParams = {
  refetchOnWindowFocus?: 'always' | false
}

export const useGetTrustCenter = ({ refetchOnWindowFocus = false }: TUseGetTrustCenterParams = {}) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery({
    queryKey: TRUST_CENTER_QUERY_KEY,
    queryFn: async () => client.request<GetTrustCenterQuery>(GET_ALL_TRUST_CENTERS),
    refetchOnWindowFocus,
  })

  return {
    ...queryResult,
    trustCenter: queryResult.data?.trustCenters?.edges?.[0]?.node,
  }
}

export const useGetTrustCenterDashboard = () => {
  const { client } = useGraphQLClient()
  const { data, isLoading } = useModuleGatedQuery({
    objectType: ObjectTypes.TRUST_CENTER,
    queryKey: [...TRUST_CENTER_QUERY_KEY, 'dashboard'],
    queryFn: () => client.request<GetTrustCenterDashboardQuery>(GET_TRUST_CENTER_DASHBOARD),
  })

  return { trustCenter: data?.trustCenters?.edges?.[0]?.node, isLoading }
}

export type TrustCenterEdge = NonNullable<NonNullable<GetTrustCenterQuery['trustCenters']>['edges']>[number]
export type TrustCenterNode = NonNullable<NonNullable<NonNullable<GetTrustCenterQuery['trustCenters']>['edges']>[number]>['node']
export type TrustCenterSetting = NonNullable<TrustCenterNode>['setting'] | null | undefined
export type TrustCenterWatermarkConfig = NonNullable<TrustCenterNode>['watermarkConfig']
export type TrustCenterPreviewSetting = NonNullable<NonNullable<TrustCenterNode>['previewSetting']> | null | undefined

export const useUpdateTrustCenterSetting = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateTrustCenterSettingMutation, Error, UpdateTrustCenterSettingMutationVariables>({
    mutationFn: async (variables) => {
      const { logoFile, faviconFile, ...rest } = variables
      if (logoFile || faviconFile) {
        return fetchGraphQLWithUpload({
          query: UPDATE_TRUST_CENTER_SETTING,
          variables: {
            ...rest,
            logoFile,
            faviconFile,
          },
        })
      }

      return client.request<UpdateTrustCenterSettingMutation, UpdateTrustCenterSettingMutationVariables>(UPDATE_TRUST_CENTER_SETTING, rest)
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: TRUST_CENTER_QUERY_KEY,
      }),
  })
}

export const useCreateCustomDomain = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<CreateCustomDomainMutation, Error, CreateCustomDomainMutationVariables>({
    mutationFn: async (variables) => {
      return client.request<CreateCustomDomainMutation, CreateCustomDomainMutationVariables>(CREATE_CUSTOM_DOMAIN, variables)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: TRUST_CENTER_QUERY_KEY,
      })
    },
  })
}

export const useSetupTrustCenterDomains = () => {
  const { client } = useGraphQLClient()

  return useMutation<SetupTrustCenterDomainsMutation, Error, SetupTrustCenterDomainsMutationVariables>({
    mutationFn: async (variables) => client.request<SetupTrustCenterDomainsMutation, SetupTrustCenterDomainsMutationVariables>(SETUP_TRUST_CENTER_DOMAINS, variables),
  })
}

type TPollTrustCenterPreviewDomainArgs = {
  enabled: boolean
  intervalMs: number
  hasPreviewDomain: boolean
  previewStatus?: TrustCenterTrustCenterPreviewStatus | null
}

export const usePollTrustCenterPreviewDomain = ({ enabled, intervalMs, hasPreviewDomain, previewStatus }: TPollTrustCenterPreviewDomainArgs) => {
  const { client, queryClient } = useGraphQLClient()

  const { data, dataUpdatedAt } = useQuery({
    queryKey: [...TRUST_CENTER_QUERY_KEY, 'previewDomainPoll'],
    queryFn: async () => client.request<GetTrustCenterPreviewDomainQuery>(GET_TRUST_CENTER_PREVIEW_DOMAIN),
    enabled,
    refetchInterval: enabled ? intervalMs : false,
    gcTime: 0,
  })

  const polled = data?.trustCenters?.edges?.[0]?.node
  const hasChanged = enabled && !!polled && (!!polled.previewDomain !== hasPreviewDomain || polled.previewStatus !== previewStatus)

  useEffect(() => {
    if (hasChanged) queryClient.invalidateQueries({ queryKey: TRUST_CENTER_QUERY_KEY, exact: true })
  }, [hasChanged, dataUpdatedAt, queryClient])
}

export function useDeleteCustomDomain() {
  const { client, queryClient } = useGraphQLClient()

  return useMutation({
    mutationFn: async (variables: { deleteCustomDomainId: string }) => {
      return await client.request(DELETE_CUSTOM_DOMAIN, variables)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: TRUST_CENTER_QUERY_KEY,
      })
    },
  })
}

export function useValidateCustomDomain() {
  const { client, queryClient } = useGraphQLClient()

  return useMutation({
    mutationFn: async (variables: { validateCustomDomainId: string }) => {
      return await client.request(VALIDATE_CUSTOM_DOMAIN, variables)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: TRUST_CENTER_QUERY_KEY,
      })
    },
  })
}

export const useUpdateTrustCenterWatermarkConfig = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateTrustCenterWatermarkConfigMutation, unknown, UpdateTrustCenterWatermarkConfigMutationVariables>({
    mutationFn: async (variables) => {
      const { updateTrustCenterWatermarkConfigId, input, watermarkFile } = variables

      if (watermarkFile) {
        return fetchGraphQLWithUpload({
          query: UPDATE_TRUST_CENTER_WATERMARK_CONFIG,
          variables: {
            updateTrustCenterWatermarkConfigId,
            input,
            watermarkFile,
          },
        })
      }

      return client.request<UpdateTrustCenterWatermarkConfigMutation, UpdateTrustCenterWatermarkConfigMutationVariables>(UPDATE_TRUST_CENTER_WATERMARK_CONFIG, {
        updateTrustCenterWatermarkConfigId,
        input,
      })
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: TRUST_CENTER_QUERY_KEY,
      })
    },
  })
}

type UseGetTrustCenterPostsArgs = {
  enabled?: boolean
}

export const useGetTrustCenterPosts = ({ enabled = true }: UseGetTrustCenterPostsArgs = {}) => {
  const { client } = useGraphQLClient()
  const { trustCenter, isPending: isTrustCenterPending, error: trustCenterError } = useGetTrustCenter()
  const trustCenterId = trustCenter?.id ?? ''

  const query = useQuery<GetTrustCenterPostsQuery>({
    queryKey: ['trustCenter', 'posts', trustCenterId],
    queryFn: () =>
      client.request<GetTrustCenterPostsQuery, GetTrustCenterPostsQueryVariables>(GET_ALL_TRUST_CENTER_POSTS, {
        trustCenterId,
        where: { hasTrustCenterFaqs: false },
      }),
    enabled: !!trustCenterId && enabled,
  })

  return {
    ...query,
    error: query.error ?? trustCenterError,
    posts: query.data?.trustCenter?.posts?.edges ?? [],
    isLoadingPosts: enabled && (isTrustCenterPending || (!!trustCenterId && query.isPending)),
  }
}

export const useUpdateTrustCenter = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateTrustCenterMutation, Error, UpdateTrustCenterMutationVariables>({
    mutationFn: async (variables) => {
      return client.request<UpdateTrustCenterMutation, UpdateTrustCenterMutationVariables>(UPDATE_TRUST_CENTER, variables)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: TRUST_CENTER_QUERY_KEY,
      })
    },
  })
}

export const useUpdateTrustCenterPost = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateTrustCenterPostMutation, Error, UpdateTrustCenterPostMutationVariables>({
    mutationFn: async (variables) => {
      return client.request<UpdateTrustCenterPostMutation, UpdateTrustCenterPostMutationVariables>(UPDATE_TRUST_CENTER_POST, variables)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['trustCenter', 'posts'],
      })
    },
  })
}

type UseGetTrustCenterLastUpdated = {
  trustCenterId: string
  enabled?: boolean
}

export const useGetTrustCenterLastUpdated = ({ trustCenterId, enabled }: UseGetTrustCenterLastUpdated) => {
  const { client } = useGraphQLClient()

  return useQuery<TrustCenterLastUpdatedQuery>({
    queryKey: ['trustCenterLastUpdated', trustCenterId],
    queryFn: () =>
      client.request<TrustCenterLastUpdatedQuery, TrustCenterLastUpdatedQueryVariables>(GET_ALL_TRUST_CENTER_LAST_UPDATED, {
        trustCenterId,
      }),
    enabled: !!trustCenterId || !enabled,
  })
}
