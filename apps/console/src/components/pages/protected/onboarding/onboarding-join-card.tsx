import OnboardingNewOrganizationFooter from '@/components/pages/protected/onboarding/onboarding-new-organization-footer'
import { JoinableOrganizationsPanel } from '@/components/shared/organization/joinable-organizations/joinable-organizations-panel'
import { ONBOARDING_ROUTE } from '@/constants'
import { type JoinableOrganizationsResponse } from '@/lib/query-hooks/join-requests'

type OnboardingJoinCardProps = {
  joinable?: JoinableOrganizationsResponse
  onSetUpOrganization: () => void
}

const OnboardingJoinCard = ({ joinable, onSetUpOrganization }: OnboardingJoinCardProps) => {
  const hasPendingRequest = !!joinable?.organizations?.some((organization) => organization.requested)

  return (
    <JoinableOrganizationsPanel joinable={joinable} returnPath={ONBOARDING_ROUTE}>
      {hasPendingRequest && (
        <p className="text-sm text-muted-foreground">
          After an admin accepts your request, log out and log back in to open the organization. If you were invited, use the link in your invitation email.
        </p>
      )}
      <OnboardingNewOrganizationFooter onSetUpOrganization={onSetUpOrganization} />
    </JoinableOrganizationsPanel>
  )
}

export default OnboardingJoinCard
