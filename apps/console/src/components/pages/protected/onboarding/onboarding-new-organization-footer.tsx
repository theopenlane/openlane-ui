import { Button } from '@theopenlane/ui/button'
import { elementAnchor } from '@/components/shared/element-anchor/element-anchor'

type OnboardingNewOrganizationFooterProps = {
  onSetUpOrganization: () => void
}

const OnboardingNewOrganizationFooter = ({ onSetUpOrganization }: OnboardingNewOrganizationFooterProps) => (
  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
    <div className="flex flex-col gap-1">
      <p className="font-medium">Need a separate organization?</p>
      <p className="text-sm text-muted-foreground">Set one up for your own team.</p>
    </div>
    <Button type="button" variant="outline" onClick={onSetUpOrganization} {...elementAnchor('onboarding-set-up-organization')}>
      Set up a new organization
    </Button>
  </div>
)

export default OnboardingNewOrganizationFooter
