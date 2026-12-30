'use client'

import { useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Button } from '@theopenlane/ui/button'
import { Callout } from '@/components/shared/callout/callout'
import { FormMessage } from '@theopenlane/ui/form'
import { OauthGrantOAuthGrantKind } from '@repo/codegen/src/schema'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { currentLocationPath } from '@/utils/return-to'
import { switchFailureMessage, useSwitchOrganization } from '@/hooks/useSwitchOrganization'
import { useExclusiveAction } from '@/hooks/useExclusiveAction'
import { useOrganization } from '@/hooks/useOrganization'
import { useUserMustSSO } from '@/hooks/useUserMustSSO'
import { startTokenSSOAuthorization } from '@/lib/auth/utils/sso-authorize'
import { useFetchActivePersonalOauthGrant } from '@/lib/graphql-hooks/oauth-grant'
import { OAUTH_COMPLETE_PATH } from '@/constants/oauth-routes'
import { clearPendingOAuthRedirect, savePendingOAuthRedirect } from '@/lib/oauth/pending-redirect'
import { type AccessSelection, buildAccessRows, getDefaultSelection, getGrantedScopes, getGrantKind } from '@/lib/oauth/consent-access'
import { isSafeOAuthRedirect } from '@/lib/oauth/redirect'
import { isOAuthRequestId } from '@/lib/oauth/request-id'
import { OAuthConsentError, useOAuthAuthorizationRequest, useSubmitOAuthConsent } from '@/lib/query-hooks/oauth-consent'
import { capitalizeFirstLetter } from '@/lib/auth/utils/strings'
import { parseErrorMessage, UserFacingError } from '@/utils/graphQlErrorMatcher'
import { toHostname } from '@/utils/normalizeUrl'
import { AccessSection } from './access-section'
import { AppTiles } from './app-tiles'
import { OrganizationField } from './organization-field'
import { ConnectedAppsLink } from '../shared/connected-apps-link'
import { OAuthCard } from '../shared/oauth-card'
import { SSOAuthorizationFailed } from './sso-authorization-failed'

const INVALID_REQUEST_MESSAGE = 'This link is missing its authorization request. Go back to the application and connect again.'
const EXPIRED_REQUEST_MESSAGE = 'This authorization request expired or was already used. Go back to the application and connect again.'
const SIGNED_OUT_MESSAGE = 'Your session has ended. Reload this page to sign in again.'
const UNSAFE_REDIRECT_MESSAGE = 'We recorded your decision, but the application asked us to send you to an address we do not allow. Close this page.'
const FAILED_SWITCH_MESSAGE = 'We could not switch to that organization. Try again.'
const NOTHING_REQUESTED_MESSAGE = 'This application did not ask for any access, so there is nothing to approve. Deny this request.'
const NO_SCOPES_MESSAGE = 'Select at least one object to approve, or deny this request.'
const SSO_REDIRECT_MESSAGE = 'Access approved. Taking you to your identity provider to authorize this connection for SSO.'
const GRANT_NOT_FOUND_MESSAGE = 'the new connection could not be found'
const STORAGE_BLOCKED_MESSAGE = 'browser storage is blocked, so we could not return you to the application afterwards'

const TERMINAL_STATUS_MESSAGES: Partial<Record<number, string>> = {
  401: SIGNED_OUT_MESSAGE,
  404: EXPIRED_REQUEST_MESSAGE,
}

type Action = 'approve' | 'deny' | 'switch'

type SSOFailure = { redirectURL: string; reason: string }

const getTerminalMessage = (error: Error | null) => (error instanceof OAuthConsentError ? TERMINAL_STATUS_MESSAGES[error.status] : undefined)

const describeError = (error: Error | null) => error && (getTerminalMessage(error) ?? capitalizeFirstLetter(error.message))

const OAuthConsent: React.FC = () => {
  const requestId = useSearchParams().get('request_id')
  const { data: session } = useSession()
  const { currentOrgId, allOrgs, isLoadingOrganizations } = useOrganization()
  const switchOrganization = useSwitchOrganization()
  const { pending, runExclusive } = useExclusiveAction<Action>()
  const { data: request, error: requestError } = useOAuthAuthorizationRequest(requestId, currentOrgId)
  const { mutateAsync: submitConsent, error: submitError, reset: resetSubmit } = useSubmitOAuthConsent()
  const fetchActivePersonalGrant = useFetchActivePersonalOauthGrant()
  const mustSSO = useUserMustSSO()
  const [edits, setEdits] = useState<AccessSelection | null>(null)
  const [switchError, setSwitchError] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<string | null>(null)
  const [ssoFailure, setSSOFailure] = useState<SSOFailure | null>(null)

  const isValidRequest = isOAuthRequestId(requestId)
  const rows = useMemo(() => (request ? buildAccessRows(request) : []), [request])
  const selection = edits ?? getDefaultSelection(rows)
  const grantedScopes = request ? getGrantedScopes(request, rows, selection) : []
  const isOrganizationInstall = !!request && getGrantKind(request) === OauthGrantOAuthGrantKind.ORGANIZATION
  const isPersonalInstall = !!request && !isOrganizationInstall
  const requiresSSOAuthorization = isPersonalInstall && mustSSO === true
  const isSSOStatusUnknown = isPersonalInstall && (mustSSO === undefined || !session?.user?.userId)

  const organizations = allOrgs.flatMap((edge) => (edge?.node && (!edge.node.personalOrg || edge.node.id === currentOrgId) ? [{ id: edge.node.id, name: edge.node.displayName }] : []))

  const isDecided = outcome !== null || ssoFailure !== null
  const isClosed = isDecided || !!getTerminalMessage(requestError) || !!getTerminalMessage(submitError)
  const hasNothingSelected = !!request && grantedScopes.length === 0

  const getMessage = () => {
    if (!isValidRequest) return INVALID_REQUEST_MESSAGE
    const failure = switchError ?? describeError(submitError) ?? describeError(requestError)
    if (failure) return failure
    if (!hasNothingSelected) return null
    return rows.length > 0 ? NO_SCOPES_MESSAGE : NOTHING_REQUESTED_MESSAGE
  }

  const decide = (action: 'approve' | 'deny') =>
    runExclusive(action, async () => {
      if (!requestId) return
      setSwitchError(null)

      try {
        const reply = await submitConsent(
          action === 'approve' && request ? { requestID: requestId, approve: true, kind: getGrantKind(request), scopes: grantedScopes } : { requestID: requestId, approve: false },
        )

        if (!isSafeOAuthRedirect(reply.redirectURL)) {
          setOutcome(UNSAFE_REDIRECT_MESSAGE)
          return
        }

        if (action === 'approve' && requiresSSOAuthorization && (await authorizeConnectionForSSO(reply.redirectURL))) {
          return
        }

        setOutcome(`${action === 'approve' ? 'Access approved' : 'Access denied'}. You can close this page and return to the application.`)
        window.location.assign(reply.redirectURL)
      } catch {
        return
      }
    })

  const authorizeConnectionForSSO = async (redirectURL: string): Promise<boolean> => {
    try {
      const userId = session?.user?.userId
      if (!request || !currentOrgId || !userId) throw new UserFacingError(GRANT_NOT_FOUND_MESSAGE)

      const grant = await fetchActivePersonalGrant({ clientID: request.clientID, userID: userId, ownerID: currentOrgId })
      if (!grant) throw new UserFacingError(GRANT_NOT_FOUND_MESSAGE)
      if (grant.ssoAuthorizations?.[currentOrgId]) return false

      if (!savePendingOAuthRedirect(redirectURL, request.clientName)) throw new UserFacingError(STORAGE_BLOCKED_MESSAGE)

      setOutcome(SSO_REDIRECT_MESSAGE)
      await startTokenSSOAuthorization({ organizationId: currentOrgId, tokenId: grant.id, tokenType: 'oauth', returnPath: OAUTH_COMPLETE_PATH })
    } catch (error) {
      clearPendingOAuthRedirect()
      setOutcome(null)
      setSSOFailure({ redirectURL, reason: parseErrorMessage(error) })
    }

    return true
  }

  const switchTo = (organizationId: string) =>
    runExclusive('switch', async () => {
      setSwitchError(null)
      resetSubmit()

      const outcome = await switchOrganization(organizationId, currentLocationPath())
      if (outcome.status === 'failed') {
        setSwitchError(switchFailureMessage(outcome, FAILED_SWITCH_MESSAGE))
      }
    })

  const isLoadingRequest = isValidRequest && !request && !requestError
  const isBusy = pending !== null || isClosed
  const clientHost = toHostname(request?.clientID)
  const currentOrganizationName = organizations.find((organization) => organization.id === currentOrgId)?.name

  const renderHeading = () => {
    if (isLoadingRequest) {
      return (
        <>
          <Skeleton className="h-7 w-full max-w-[320px] rounded" />
          <Skeleton className="h-5 w-full max-w-[200px] rounded" />
        </>
      )
    }

    return (
      <>
        <h1 className="text-xl font-bold break-words">{request ? `${request.clientName} wants to access Openlane` : 'Authorize application'}</h1>
        {clientHost && <p className="text-sm text-muted-foreground">Requested by {clientHost}</p>}
      </>
    )
  }

  const renderExplanation = () => {
    if (!request) return null

    return (
      <>
        <p className="text-sm text-muted-foreground">
          {isOrganizationInstall
            ? `${request.clientName} acts on its own in this organization, not as you. It keeps its access if you leave the organization.`
            : `${request.clientName} acts as you in this organization. It can only see and change what you can, and loses access if you leave the organization.`}
        </p>
        {requiresSSOAuthorization && (
          <Callout variant="info">
            {currentOrganizationName ?? 'This organization'} requires single sign-on. After you approve, you sign in with your identity provider to authorize {request.clientName} for SSO before
            returning to it.
          </Callout>
        )}
      </>
    )
  }

  return (
    <OAuthCard>
      <AppTiles logoURI={request?.logoURI} />
      <div className="flex flex-col items-center gap-1 text-center">{renderHeading()}</div>

      {isValidRequest && !isDecided && (
        <div className="flex flex-col gap-2">
          <OrganizationField organizations={organizations} currentOrgId={currentOrgId} isLoading={isLoadingOrganizations} disabled={isBusy} onChange={switchTo} />
          {renderExplanation()}
        </div>
      )}

      {isLoadingRequest && <Skeleton className="h-40 w-full rounded-md" />}
      {request && !isDecided && rows.length > 0 && <AccessSection rows={rows} selection={selection} disabled={isBusy} onChange={setEdits} />}

      {ssoFailure && request ? (
        <SSOAuthorizationFailed clientName={request.clientName} redirectURL={ssoFailure.redirectURL} reason={ssoFailure.reason} />
      ) : outcome ? (
        <p className="text-center text-sm" role="status">
          {outcome}
        </p>
      ) : (
        <FormMessage role="alert" className="text-center">
          {getMessage()}
        </FormMessage>
      )}

      {isValidRequest && !isClosed && (
        <div className="flex justify-end gap-2 border-t border-border pt-6">
          <Button type="button" variant="secondary" disabled={isBusy} onClick={() => decide('deny')}>
            {pending === 'deny' ? 'Denying…' : 'Deny'}
          </Button>
          <Button type="button" variant="primary" disabled={isBusy || !request || !!requestError || hasNothingSelected || isSSOStatusUnknown} onClick={() => decide('approve')}>
            {pending === 'approve' ? 'Approving…' : 'Approve'}
          </Button>
        </div>
      )}

      <p className="text-center text-xs text-muted-foreground">
        Only approve applications you trust.
        <ConnectedAppsLink prefix=" Revoke access at any time in" suffix="." />
      </p>
    </OAuthCard>
  )
}

export default OAuthConsent
