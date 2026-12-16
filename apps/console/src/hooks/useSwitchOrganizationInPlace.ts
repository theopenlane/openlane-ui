import { useApplyOrganizationSwitch } from '@/hooks/useApplyOrganizationSwitch'
import { handleSSORedirect, switchOrganization } from '@/lib/user'

export const useSwitchOrganizationInPlace = () => {
  const applyOrganizationSwitch = useApplyOrganizationSwitch()

  return async (organizationId: string): Promise<boolean> => {
    try {
      const response = await switchOrganization({ target_organization_id: organizationId })

      if (handleSSORedirect(response, `${window.location.pathname}${window.location.search}`)) return true

      return !!response.access_token && (await applyOrganizationSwitch(organizationId, response))
    } catch {
      return false
    }
  }
}
