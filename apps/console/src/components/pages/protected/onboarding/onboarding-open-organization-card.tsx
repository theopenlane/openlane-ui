import { Button } from '@theopenlane/ui/button'
import { Panel, PanelHeader } from '@theopenlane/ui/panel'
import OnboardingNewOrganizationFooter from '@/components/pages/protected/onboarding/onboarding-new-organization-footer'
import { Avatar } from '@/components/shared/avatar/avatar'
import { existingOrganizationsStyles } from '@/components/shared/organization/existing-organizations/existing-organizations.styles'
import { type TCurrentUserOrganization } from '@/lib/graphql-hooks/organization'

type OnboardingOpenOrganizationCardProps = {
  organizations: TCurrentUserOrganization[]
  onOpen: (organizationId: string) => void
  onSetUpOrganization: () => void
}

const OnboardingOpenOrganizationCard = ({ organizations, onOpen, onSetUpOrganization }: OnboardingOpenOrganizationCardProps) => {
  const { container, orgWrapper, orgInfo, orgSelect, orgTitle } = existingOrganizationsStyles()

  return (
    <div className={container()}>
      <Panel>
        <PanelHeader heading="You are already in an organization" subheading="Open it to start working with your team." />
        {organizations.map((organization) => (
          <div key={organization.id} className={orgWrapper()}>
            <Avatar entity={organization} />
            <div className={orgInfo()}>
              <div className={orgTitle()}>{organization.displayName}</div>
            </div>
            <div className={orgSelect()}>
              <Button type="button" onClick={() => onOpen(organization.id)}>
                Open
              </Button>
            </div>
          </div>
        ))}
        <OnboardingNewOrganizationFooter onSetUpOrganization={onSetUpOrganization} />
      </Panel>
    </div>
  )
}

export default OnboardingOpenOrganizationCard
