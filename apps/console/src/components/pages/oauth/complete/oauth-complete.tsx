'use client'

import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { FormMessage } from '@theopenlane/ui/form'
import { LoadingSpinner } from '@/components/shared/loading/loading-spinner'
import { describeSsoTokenError } from '@/lib/auth/utils/sso-callback-error'
import { clearPendingOAuthRedirect, readPendingOAuthRedirect, type TPendingOAuthRedirect } from '@/lib/oauth/pending-redirect'
import { SSOAuthorizationFailed } from '../consent/sso-authorization-failed'
import { ConnectedAppsLink } from '../shared/connected-apps-link'
import { OAuthCard } from '../shared/oauth-card'

type CompletionState =
  { kind: 'pending' } | { kind: 'lost'; isAuthorized: boolean } | { kind: 'authorized'; pending: TPendingOAuthRedirect } | { kind: 'failed'; pending: TPendingOAuthRedirect; reason: string }

const OAuthComplete: React.FC = () => {
  const searchParams = useSearchParams()
  const [state, setState] = useState<CompletionState>({ kind: 'pending' })
  const completionStartedRef = useRef(false)

  useEffect(() => {
    if (completionStartedRef.current) return
    completionStartedRef.current = true

    const pending = readPendingOAuthRedirect()
    clearPendingOAuthRedirect()
    const isAuthorized = searchParams.get('token_authorized') === '1'

    if (!pending) {
      setState({ kind: 'lost', isAuthorized })
      return
    }

    if (!isAuthorized) {
      setState({ kind: 'failed', pending, reason: describeSsoTokenError(searchParams.get('error') ?? '') })
      return
    }

    setState({ kind: 'authorized', pending })
    window.location.assign(pending.redirectURL)
  }, [searchParams])

  const renderBody = () => {
    switch (state.kind) {
      case 'pending':
        return <LoadingSpinner label="Finishing the connection" className="h-24" />
      case 'authorized':
        return (
          <p className="text-center text-sm" role="status">
            {state.pending.clientName} is authorized for SSO. Returning you to it now, or close this page and go back to the application.
          </p>
        )
      case 'failed':
        return <SSOAuthorizationFailed clientName={state.pending.clientName} redirectURL={state.pending.redirectURL} reason={state.reason} />
      case 'lost':
        if (state.isAuthorized) {
          return (
            <p className="text-center text-sm" role="status">
              The connection is now authorized for SSO, but the sign-in took too long to hand it back to the application. Connect again from the application to finish.
            </p>
          )
        }
        return (
          <FormMessage role="alert" className="text-center">
            This authorization link expired or was already used. Connect again from the application
            <ConnectedAppsLink prefix=", or check its status in" />.
          </FormMessage>
        )
    }
  }

  return (
    <OAuthCard>
      <h1 className="text-center text-xl font-bold">Finish connecting</h1>
      {renderBody()}
    </OAuthCard>
  )
}

export default OAuthComplete
