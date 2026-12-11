'use client'

import { useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@repo/ui/button'
import { FormMessage } from '@repo/ui/form'
import { OauthGrantOAuthGrantKind } from '@repo/codegen/src/schema'
import { Link } from '@/components/shared/link/link'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { useSwitchOrganizationInPlace } from '@/hooks/useSwitchOrganizationInPlace'
import { useExclusiveAction } from '@/hooks/useExclusiveAction'
import { useOrganization } from '@/hooks/useOrganization'
import { type AccessSelection, buildAccessRows, getDefaultSelection, getGrantedScopes, getGrantKind } from '@/lib/oauth/consent-access'
import { isSafeOAuthRedirect } from '@/lib/oauth/redirect'
import { isOAuthRequestId } from '@/lib/oauth/request-id'
import { OAuthConsentError, useOAuthAuthorizationRequest, useSubmitOAuthConsent } from '@/lib/query-hooks/oauth-consent'
import { capitalizeFirstLetter } from '@/lib/auth/utils/strings'
import { useHasModule } from '@/lib/subscription-plan/hooks/use-module-access'
import { PlanEnum } from '@/lib/subscription-plan/plan-enum'
import { toHostname } from '@/utils/normalizeUrl'
import { AccessSection } from './access-section'
import { AppTiles } from './app-tiles'
import { OrganizationField } from './organization-field'

const CONNECTED_APPS_HREF = '/developers/connected-apps'

const INVALID_REQUEST_MESSAGE = 'This link is missing its authorization request. Go back to the application and connect again.'
const EXPIRED_REQUEST_MESSAGE = 'This authorization request expired or was already used. Go back to the application and connect again.'
const SIGNED_OUT_MESSAGE = 'Your session has ended. Reload this page to sign in again.'
const UNSAFE_REDIRECT_MESSAGE = 'We recorded your decision, but the application asked us to send you to an address we do not allow. Close this page.'
const FAILED_SWITCH_MESSAGE = 'We could not switch to that organization. Try again.'
const NOTHING_REQUESTED_MESSAGE = 'This application did not ask for any access, so there is nothing to approve. Deny this request.'
const NO_SCOPES_MESSAGE = 'Select at least one object to approve, or deny this request.'

const TERMINAL_STATUS_MESSAGES: Partial<Record<number, string>> = {
  401: SIGNED_OUT_MESSAGE,
  404: EXPIRED_REQUEST_MESSAGE,
}

type Action = 'approve' | 'deny' | 'switch'

const getTerminalMessage = (error: Error | null) => (error instanceof OAuthConsentError ? TERMINAL_STATUS_MESSAGES[error.status] : undefined)

const describeError = (error: Error | null) => error && (getTerminalMessage(error) ?? capitalizeFirstLetter(error.message))

const OAuthConsent: React.FC = () => {
  const requestId = useSearchParams().get('request_id')
  const { currentOrgId, allOrgs, isLoadingOrganizations } = useOrganization()
  const canManageApps = useHasModule(PlanEnum.MCP_ADDON)
  const switchInPlace = useSwitchOrganizationInPlace()
  const { pending, runExclusive } = useExclusiveAction<Action>()
  const { data: request, error: requestError } = useOAuthAuthorizationRequest(requestId, currentOrgId)
  const { mutateAsync: submitConsent, error: submitError, reset: resetSubmit } = useSubmitOAuthConsent()
  const [edits, setEdits] = useState<AccessSelection | null>(null)
  const [switchError, setSwitchError] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<string | null>(null)

  const isValidRequest = isOAuthRequestId(requestId)
  const rows = useMemo(() => (request ? buildAccessRows(request) : []), [request])
  const selection = edits ?? getDefaultSelection(rows)
  const grantedScopes = request ? getGrantedScopes(request, rows, selection) : []
  const isOrganizationInstall = !!request && getGrantKind(request) === OauthGrantOAuthGrantKind.ORGANIZATION

  const organizations = allOrgs.flatMap((edge) => (edge?.node && (!edge.node.personalOrg || edge.node.id === currentOrgId) ? [{ id: edge.node.id, name: edge.node.displayName }] : []))

  const isClosed = outcome !== null || !!getTerminalMessage(requestError) || !!getTerminalMessage(submitError)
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

        setOutcome(`${action === 'approve' ? 'Access approved' : 'Access denied'}. You can close this page and return to the application.`)
        window.location.assign(reply.redirectURL)
      } catch {
        return
      }
    })

  const switchTo = (organizationId: string) =>
    runExclusive('switch', async () => {
      setSwitchError(null)
      resetSubmit()

      if (!(await switchInPlace(organizationId))) {
        setSwitchError(FAILED_SWITCH_MESSAGE)
      }
    })

  const isLoadingRequest = isValidRequest && !request && !requestError
  const isBusy = pending !== null || isClosed
  const clientHost = toHostname(request?.clientID)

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
      <p className="text-sm text-muted-foreground">
        {isOrganizationInstall
          ? `${request.clientName} acts on its own in this organization, not as you. It keeps its access if you leave the organization.`
          : `${request.clientName} acts as you in this organization. It can only see and change what you can, and loses access if you leave the organization.`}
      </p>
    )
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-surface-0 px-4 py-12 dark:bg-dk-surface-0">
      <div className="flex w-full max-w-xl flex-col gap-6 rounded-lg border border-border bg-card p-6 shadow-md sm:p-8">
        <AppTiles logoURI={request?.logoURI} />
        <div className="flex flex-col items-center gap-1 text-center">{renderHeading()}</div>

        {isValidRequest && outcome === null && (
          <div className="flex flex-col gap-2">
            <OrganizationField organizations={organizations} currentOrgId={currentOrgId} isLoading={isLoadingOrganizations} disabled={isBusy} onChange={switchTo} />
            {renderExplanation()}
          </div>
        )}

        {isLoadingRequest && <Skeleton className="h-40 w-full rounded-md" />}
        {request && outcome === null && rows.length > 0 && <AccessSection rows={rows} selection={selection} disabled={isBusy} onChange={setEdits} />}

        {outcome ? (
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
            <Button type="button" variant="primary" disabled={isBusy || !request || !!requestError || hasNothingSelected} onClick={() => decide('approve')}>
              {pending === 'approve' ? 'Approving…' : 'Approve'}
            </Button>
          </div>
        )}

        <p className="text-center text-xs text-muted-foreground">
          Only approve applications you trust.
          {canManageApps && (
            <>
              {' '}
              Revoke access at any time in <Link href={CONNECTED_APPS_HREF}>Developers › Connected apps</Link>.
            </>
          )}
        </p>
      </div>
    </main>
  )
}

export default OAuthConsent
