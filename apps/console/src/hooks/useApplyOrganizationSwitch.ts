import { useSession } from 'next-auth/react'
import { useQueryClient } from '@tanstack/react-query'
import { type SwitchOrganizationResponse } from '@/lib/user'

// useApplyOrganizationSwitch returns a function that moves the signed-in session to the organization a switch
// returned tokens for and drops the data cached for the previous one. It resolves false when there is no session to update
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
    requestAnimationFrame(async () => {
      await queryClient.invalidateQueries()
    })

    return true
  }
}
