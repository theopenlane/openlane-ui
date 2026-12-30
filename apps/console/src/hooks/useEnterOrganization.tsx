import { useRouter } from 'next/navigation'
import { ToastAction } from '@theopenlane/ui/toast'
import { PROFILE_ROUTE } from '@/constants'
import { useNotification } from '@/hooks/useNotification'
import { type SwitchOrganizationOutcome, useSwitchOrganization } from '@/hooks/useSwitchOrganization'

export const useEnterOrganization = () => {
  const switchOrganization = useSwitchOrganization()
  const { errorNotification } = useNotification()
  const { push } = useRouter()

  return async (organizationId: string, returnPath?: string): Promise<SwitchOrganizationOutcome['status']> => {
    const outcome = await switchOrganization(organizationId, returnPath)

    if (outcome.status === 'failed') {
      errorNotification({
        title: 'Unable to switch organization',
        description: outcome.message ?? 'Please try again.',
        action: outcome.needsTfa ? (
          <ToastAction altText="Open your profile to set up two-factor authentication" onClick={() => push(PROFILE_ROUTE)}>
            Open profile
          </ToastAction>
        ) : undefined,
      })
    }

    return outcome.status
  }
}
