'use client'

import { useGraphQLClient } from '@/hooks/useGraphQLClient'
import {
  GET_ALL_ORGANIZATIONS,
  GET_ORGANIZATION_NAME_BY_ID,
  GET_SINGLE_ORGANIZATION_MEMBERS,
  GET_INVITES,
  GET_ORGANIZATION_BILLING,
  GET_ORGANIZATION_PAYMENT_METHODS,
  GET_ORGANIZATION_SETTING,
  GET_ORGANIZATION_DOMAINS,
  GET_BILLING_EMAIL,
  CREATE_ORGANIZATION,
  CREATE_BULK_INVITE,
  DELETE_ORGANIZATION_INVITE,
  UPDATE_INVITE,
  DELETE_ORGANIZATION,
  UPDATE_ORGANIZATION,
  GET_ORGANIZATION_BILLING_BANNER,
  UPDATE_ORG_SETTING,
  TRANSFER_ORGANIZATION_OWNERSHIP,
  LEAVE_ORGANIZATION,
} from '@repo/codegen/query/organization'
import {
  type GetAllOrganizationsQuery,
  type GetAllOrganizationsQueryVariables,
  type GetSingleOrganizationMembersQuery,
  type GetSingleOrganizationMembersQueryVariables,
  type GetInvitesQuery,
  type GetOrganizationBillingQuery,
  type GetOrganizationBillingQueryVariables,
  type GetOrganizationPaymentMethodsQuery,
  type GetOrganizationSettingQuery,
  type GetOrganizationSettingQueryVariables,
  type GetOrganizationDomainsQuery,
  type GetOrganizationDomainsQueryVariables,
  type GetBillingEmailQuery,
  type GetBillingEmailQueryVariables,
  type CreateOrganizationMutation,
  type CreateOrganizationMutationVariables,
  type UpdateOrganizationMutation,
  type UpdateOrganizationMutationVariables,
  type CreateBulkInviteMutation,
  type CreateBulkInviteMutationVariables,
  type UpdateInviteMutation,
  type UpdateInviteMutationVariables,
  type DeleteOrganizationInviteMutation,
  type DeleteOrganizationInviteMutationVariables,
  type DeleteOrganizationMutation,
  type DeleteOrganizationMutationVariables,
  type GetOrganizationNameByIdQuery,
  type GetOrganizationNameByIdQueryVariables,
  type GetInvitesQueryVariables,
  type GetOrganizationBillingBannerQuery,
  type GetOrganizationBillingBannerQueryVariables,
  type UpdateOrganizationSettingMutationVariables,
  type UpdateOrganizationSettingMutation,
  type TransferOrganizationOwnershipMutationVariables,
  type TransferOrganizationOwnershipMutation,
  type MutationLeaveOrganizationArgs,
  OrgMembershipRole,
} from '@repo/codegen/src/schema'
import { skipToken, useMutation, useQuery, type QueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { fetchGraphQLWithUpload } from '../fetchGraphql'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { useMemo } from 'react'
import { getNodes } from './connection'
import { EMAIL_TEMPLATE_CATALOG_QUERY_ROOT } from './email-template'
import { currentUserOrganizationsQueryKey, invalidateCurrentUserOrganizations, invalidateMembershipQueries } from './membership-cache'

export const useGetOrganizationNameById = (organizationId: string | undefined) => {
  const { client } = useGraphQLClient()

  return useQuery<GetOrganizationNameByIdQuery, GetOrganizationNameByIdQueryVariables>({
    queryKey: ['organizations', organizationId],
    queryFn: async () => client.request(GET_ORGANIZATION_NAME_BY_ID, { organizationId }),
    enabled: !!organizationId,
  })
}

export const useGetSingleOrganizationMembers = ({ organizationId, pagination, enabled = true }: { organizationId?: string; pagination?: TPagination; enabled?: boolean }) => {
  const { client } = useGraphQLClient()

  return useQuery<GetSingleOrganizationMembersQuery, GetSingleOrganizationMembersQueryVariables>({
    queryKey: ['organizationsWithMembers', organizationId, pagination?.pageSize, pagination?.page],
    queryFn: async () => client.request(GET_SINGLE_ORGANIZATION_MEMBERS, { organizationId, ...pagination?.query }),
    enabled: !!organizationId && enabled,
  })
}

export type TOrgMemberOption = {
  value: string
  label: string
}

export const useOrganizationMemberOptions = ({ enabled = true }: { enabled?: boolean } = {}) => {
  const { data: session } = useSession()
  const { data, isPending, error } = useGetSingleOrganizationMembers({ organizationId: session?.user.activeOrganizationId, enabled })

  const orgMembers = useMemo<TOrgMemberOption[] | undefined>(
    () => (data ? getNodes(data.organization?.members).map((member) => ({ value: member.user.id, label: member.user.displayName })) : undefined),
    [data],
  )

  return { orgMembers, isPending, error }
}

type UseGetOrganizationsForCurrentUserArgs = {
  refetchOnWindowFocus?: 'always' | false
}

export const useGetOrganizationsForCurrentUser = ({ refetchOnWindowFocus = false }: UseGetOrganizationsForCurrentUserArgs = {}) => {
  const { client } = useGraphQLClient()
  const { data: sessionData } = useSession()
  const userId = sessionData?.user?.userId

  const query = useQuery<GetAllOrganizationsQuery>({
    queryKey: currentUserOrganizationsQueryKey(userId),
    queryFn: userId ? () => client.request<GetAllOrganizationsQuery, GetAllOrganizationsQueryVariables>(GET_ALL_ORGANIZATIONS, { userId }) : skipToken,
    refetchOnWindowFocus,
  })

  return { ...query, isLoadingOrganizations: !!userId && query.isPending }
}

export type TCurrentUserOrganization = NonNullable<NonNullable<NonNullable<GetAllOrganizationsQuery['organizations']['edges']>[number]>['node']>

export const getCurrentUserOrgRole = (org: TCurrentUserOrganization | null | undefined) => getNodes(org?.members)[0]?.role

export const useIsOwnerInAnyOrg = () => {
  const { data, isPending, isError } = useGetOrganizationsForCurrentUser()

  const isOwner = useMemo(() => (data?.organizations?.edges ?? []).some((edge) => !edge?.node?.personalOrg && getCurrentUserOrgRole(edge?.node) === OrgMembershipRole.OWNER), [data])

  return {
    isOwner,
    isLoading: isPending,
    isError,
  }
}

type useGetInvitesProp = {
  where: GetInvitesQueryVariables['where']
  orderBy?: GetInvitesQueryVariables['orderBy']
  pagination?: TPagination
  enabled?: boolean
}

export const useGetInvites = ({ where, orderBy, pagination, enabled = true }: useGetInvitesProp) => {
  const { client } = useGraphQLClient()

  const queryResult = useQuery<GetInvitesQuery>({
    queryKey: ['invites', where, orderBy, pagination?.pageSize, pagination?.page],
    queryFn: async () => client.request(GET_INVITES, { where, orderBy, ...pagination?.query }),
    enabled,
  })

  return {
    ...queryResult,
    isLoading: queryResult.isPending,
  }
}

export const useGetOrganizationBilling = (organizationId: string | undefined) => {
  const { client } = useGraphQLClient()

  return useQuery<GetOrganizationBillingQuery, GetOrganizationBillingQueryVariables>({
    queryKey: ['organizationBilling', organizationId],
    queryFn: async () => client.request(GET_ORGANIZATION_BILLING, { organizationId }),
    enabled: !!organizationId,
  })
}

export const useGetBillingBanner = (organizationId: string | undefined) => {
  const { client } = useGraphQLClient()

  return useQuery<GetOrganizationBillingBannerQuery, GetOrganizationBillingBannerQueryVariables>({
    queryKey: ['organizationBilling', 'banner', organizationId],
    queryFn: async () => client.request(GET_ORGANIZATION_BILLING_BANNER, { organizationId }),
    enabled: !!organizationId,
  })
}

export const useGetOrganizationPaymentMethods = ({ enabled }: { enabled: boolean }) => {
  const { client } = useGraphQLClient()
  const { data: sessionData } = useSession()
  const userId = sessionData?.user?.userId
  const organizationId = sessionData?.user?.activeOrganizationId

  return useQuery<GetOrganizationPaymentMethodsQuery>({
    queryKey: ['organizationPaymentMethods', userId, organizationId],
    queryFn: async () => client.request(GET_ORGANIZATION_PAYMENT_METHODS),
    enabled: enabled && !!userId && !!organizationId,
    staleTime: 0,
    refetchOnWindowFocus: true,
    placeholderData: undefined,
  })
}

export const useGetOrganizationSetting = (organizationId: string | undefined) => {
  const { client } = useGraphQLClient()

  return useQuery<GetOrganizationSettingQuery, GetOrganizationSettingQueryVariables>({
    queryKey: ['organizationSetting', organizationId],
    queryFn: async () => client.request(GET_ORGANIZATION_SETTING, { organizationId }),
    enabled: !!organizationId,
  })
}

export const invalidateOrganizationSettingQueries = (queryClient: QueryClient, organizationId?: string) =>
  Promise.all([queryClient.invalidateQueries({ queryKey: ['organizationSetting', organizationId] }), queryClient.invalidateQueries({ queryKey: ['organizationDomains', organizationId] })])

export const useGetOrganizationDomains = (organizationId: string | undefined) => {
  const { client } = useGraphQLClient()

  const query = useQuery<GetOrganizationDomainsQuery, GetOrganizationDomainsQueryVariables>({
    queryKey: ['organizationDomains', organizationId],
    queryFn: async () => client.request(GET_ORGANIZATION_DOMAINS, { organizationId }),
    enabled: !!organizationId,
    staleTime: 0,
  })

  return { ...query, isLoadingDomains: !!organizationId && query.isPending }
}

export const useGetBillingEmail = (organizationId: string | undefined) => {
  const { client } = useGraphQLClient()

  return useQuery<GetBillingEmailQuery, GetBillingEmailQueryVariables>({
    queryKey: ['billingEmail', organizationId],
    queryFn: async () => client.request(GET_BILLING_EMAIL, { organizationId }),
    enabled: !!organizationId,
  })
}

type CreateOrgExtensions = {
  auth?: {
    access_token: string
    refresh_token: string
    authorized_organization: string
  }
}

export const useCreateOrganization = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<{ data: CreateOrganizationMutation; extensions?: CreateOrgExtensions }, unknown, CreateOrganizationMutationVariables>({
    mutationFn: async (input) => {
      const response = await client.rawRequest<CreateOrganizationMutation, CreateOrganizationMutationVariables>(CREATE_ORGANIZATION, input)

      const typedExtensions = response.extensions as CreateOrgExtensions | undefined

      return {
        data: response.data,
        extensions: typedExtensions,
      }
    },
    onSuccess: () => {
      invalidateCurrentUserOrganizations(queryClient)
    },
  })
}

export const useUpdateOrganization = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateOrganizationMutation, unknown, UpdateOrganizationMutationVariables>({
    mutationFn: async (payload) => client.request(UPDATE_ORGANIZATION, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organizations'] })
      invalidateCurrentUserOrganizations(queryClient)
      queryClient.removeQueries({ queryKey: [EMAIL_TEMPLATE_CATALOG_QUERY_ROOT] })
    },
  })
}

export const useCreateBulkInvite = () => {
  const { client } = useGraphQLClient()

  return useMutation<CreateBulkInviteMutation, unknown, CreateBulkInviteMutationVariables>({
    mutationFn: async (payload) => client.request(CREATE_BULK_INVITE, payload),
  })
}

export const useUpdateInvite = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<UpdateInviteMutation, unknown, UpdateInviteMutationVariables>({
    mutationFn: async (payload) => client.request(UPDATE_INVITE, payload),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['invites'] })
    },
  })
}

export const useDeleteOrganizationInvite = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation<DeleteOrganizationInviteMutation, unknown, DeleteOrganizationInviteMutationVariables>({
    mutationFn: async (payload) => client.request(DELETE_ORGANIZATION_INVITE, payload),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['invites'] })
    },
  })
}

type DeleteOrgAuthExtensions = {
  auth: {
    access_token: string
    refresh_token: string
    authorized_organization: string
  }
}

export const useDeleteOrganization = () => {
  const { client } = useGraphQLClient()

  return useMutation<
    {
      data: DeleteOrganizationMutation
      extensions?: DeleteOrgAuthExtensions
    },
    unknown,
    DeleteOrganizationMutationVariables
  >({
    mutationFn: async (variables) => {
      const response = await client.rawRequest<DeleteOrganizationMutation, DeleteOrganizationMutationVariables>(DELETE_ORGANIZATION, variables)

      const typedExtensions = response.extensions as DeleteOrgAuthExtensions | undefined

      return {
        data: response.data,
        extensions: typedExtensions,
      }
    },
  })
}

export const useLeaveOrganization = () => {
  const { client } = useGraphQLClient()

  return useMutation({
    mutationFn: async (variables: MutationLeaveOrganizationArgs) => client.request(LEAVE_ORGANIZATION, variables),
  })
}

export const useUpdateOrgAvatar = () => {
  const { queryClient } = useGraphQLClient()

  return useMutation({
    mutationFn: (payload: UpdateOrganizationMutationVariables) => fetchGraphQLWithUpload({ query: UPDATE_ORGANIZATION, variables: payload }),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] })
      invalidateCurrentUserOrganizations(queryClient)
    },
  })
}

export const useUpdateOrganizationSetting = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation({
    mutationFn: (payload: UpdateOrganizationSettingMutationVariables) => client.request<UpdateOrganizationSettingMutation>(UPDATE_ORG_SETTING, payload),
    onSuccess: (_data, { input }) => {
      if (input.identityProviderLoginEnforced !== undefined) {
        invalidateCurrentUserOrganizations(queryClient)
      }
    },
  })
}

export const useTransferOrganizationOwnership = () => {
  const { client, queryClient } = useGraphQLClient()

  return useMutation({
    mutationFn: (payload: TransferOrganizationOwnershipMutationVariables) => client.request<TransferOrganizationOwnershipMutation>(TRANSFER_ORGANIZATION_OWNERSHIP, payload),
    onSuccess: () => invalidateMembershipQueries(queryClient),
  })
}
