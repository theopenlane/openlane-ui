import { useSession } from 'next-auth/react'
import { useApplyOrganizationSwitch } from '@/hooks/useApplyOrganizationSwitch'
import { handleSSORedirect, switchOrganization } from '@/lib/user'

export const TFA_REQUIRED_TO_SWITCH_MESSAGE = 'This organization requires two-factor authentication. Set it up in your profile, then switch.'

type FailedSwitch = { status: 'failed'; needsTfa: boolean; message?: string }

export type SwitchOrganizationOutcome = { status: 'switched' } | { status: 'redirected' } | FailedSwitch

export const switchFailureMessage = ({ needsTfa }: FailedSwitch, fallback: string): string => (needsTfa ? TFA_REQUIRED_TO_SWITCH_MESSAGE : fallback)

export const useSwitchOrganization = () => {
  const { data: session } = useSession()
  const applyOrganizationSwitch = useApplyOrganizationSwitch()

  return async (organizationId: string, returnPath?: string): Promise<SwitchOrganizationOutcome> => {
    try {
      if (organizationId === session?.user.activeOrganizationId) {
        return (await applyOrganizationSwitch(organizationId)) ? { status: 'switched' } : { status: 'failed', needsTfa: false }
      }

      const response = await switchOrganization({ target_organization_id: organizationId })

      if (handleSSORedirect(response, returnPath)) {
        return { status: 'redirected' }
      }

      if (response.needs_tfa) {
        return { status: 'failed', needsTfa: true, message: TFA_REQUIRED_TO_SWITCH_MESSAGE }
      }

      if (!response.access_token || !(await applyOrganizationSwitch(organizationId, response))) {
        return { status: 'failed', needsTfa: false, message: response.message }
      }

      return { status: 'switched' }
    } catch {
      return { status: 'failed', needsTfa: false }
    }
  }
}
