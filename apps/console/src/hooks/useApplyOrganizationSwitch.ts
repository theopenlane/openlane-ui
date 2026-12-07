import { useSession } from 'next-auth/react'
import { useQueryClient } from '@tanstack/react-query'
import { type SwitchOrganizationResponse } from '@/lib/user'

export const useApplyOrganizationSwitch = () => {
  const { data: sessionData, update: updateSession } = useSession()
  const queryClient = useQueryClient()

  return async (organizationId: string, response: SwitchOrganizationResponse): Promise<boolean> => {
    if (!sessionData) {
      return false
    }

    await updateSession({
      user: {
        ...sessionData.user,
        accessToken: response.access_token,
        activeOrganizationId: organizationId,
        refreshToken: response.refresh_token,
      },
    })

    queryClient.clear()
    setTimeout(() => queryClient.invalidateQueries(), 0)

    return true
  }
}
