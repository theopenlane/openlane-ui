import { useSession } from 'next-auth/react'
import { useQueryClient } from '@tanstack/react-query'
import { type GetAllOrganizationsQuery } from '@repo/codegen/src/schema'
import { currentUserOrganizationsQueryKey } from '@/lib/graphql-hooks/membership-cache'
import { type SwitchOrganizationResponse } from '@/lib/user'

export const useApplyOrganizationSwitch = () => {
  const { data: sessionData, update: updateSession } = useSession()
  const queryClient = useQueryClient()

  return async (organizationId: string, response?: Pick<SwitchOrganizationResponse, 'access_token' | 'refresh_token'>): Promise<boolean> => {
    if (!sessionData) {
      return false
    }

    const cachedOrganizations = queryClient.getQueryData<GetAllOrganizationsQuery>(currentUserOrganizationsQueryKey(sessionData.user.userId))
    const isPersonalOrganization = !!cachedOrganizations?.organizations.edges?.some((edge) => edge?.node?.id === organizationId && edge.node.personalOrg)

    const updated = await updateSession({
      user: {
        ...(response && { accessToken: response.access_token, refreshToken: response.refresh_token }),
        isOnboarding: isPersonalOrganization && sessionData.user.isOnboarding,
      },
    })

    if (!updated) {
      return false
    }

    queryClient.clear()
    setTimeout(() => queryClient.invalidateQueries(), 0)

    return true
  }
}
