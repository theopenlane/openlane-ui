import { Button } from '@theopenlane/ui/button'
import { FormMessage } from '@theopenlane/ui/form'
import { ConnectedAppsLink } from '../shared/connected-apps-link'

type SSOAuthorizationFailedProps = {
  clientName: string
  redirectURL: string
  reason: string
}

export const SSOAuthorizationFailed: React.FC<SSOAuthorizationFailedProps> = ({ clientName, redirectURL, reason }) => (
  <div className="flex flex-col gap-4 text-center">
    <FormMessage role="alert">
      Access approved, but {clientName} is not authorized for SSO yet ({reason}). It can&apos;t use this organization until you authorize it
      <ConnectedAppsLink prefix=" in" />.
    </FormMessage>
    <div className="flex justify-center">
      <Button type="button" variant="secondary" onClick={() => window.location.assign(redirectURL)}>
        Continue to {clientName}
      </Button>
    </div>
  </div>
)
