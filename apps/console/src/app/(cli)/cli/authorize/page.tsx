'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Button } from '@repo/ui/button'
import { Logo } from '@repo/ui/logo'
import { FormMessage } from '@repo/ui/form'
import { useOrganization } from '@/hooks/useOrganization'
import { useApplyOrganizationSwitch } from '@/hooks/useApplyOrganizationSwitch'
import { isLoopbackUrl } from '@/lib/auth/utils/loopback'
import { handleSSORedirect, switchOrganization } from '@/lib/user'

const MISSING_REQUEST_MESSAGE = 'This login link is missing its request. Run the login command in your terminal again.'
const EXPIRED_REQUEST_MESSAGE = 'This login request expired or was already used. Run the login command in your terminal again.'
const WRONG_ORGANIZATION_MESSAGE = 'This login request was for a different organization. Run the login command in your terminal again.'
const FAILED_DECISION_MESSAGE = 'We could not record your decision. Try again, or run the login command in your terminal again.'
const FAILED_SWITCH_MESSAGE = 'We could not switch to the requested organization. Check that you are a member of it, or deny this request.'

// the API consumes a request on its first decision: it rejects unknown or expired ones with a 400 and an
// approval made from another organization with a 403
const CONSUMED_REQUEST_MESSAGES: Record<number, string> = {
  400: EXPIRED_REQUEST_MESSAGE,
  403: WRONG_ORGANIZATION_MESSAGE,
}

type Decision = 'approve' | 'deny'
type Action = Decision | 'switch'

// CLIAuthorizeConsent is the consent screen for a browser-based CLI login. The signed-in user approves or
// denies the request, and the browser is then sent to the address the CLI is listening on to finish there
const CLIAuthorizeConsent: React.FC = () => {
  const searchParams = useSearchParams()
  const requestId = searchParams?.get('request')
  const requestedOrgId = searchParams?.get('organization_id')
  const { data: sessionData } = useSession()
  const { currentOrgId, getOrganizationByID } = useOrganization()
  const applyOrganizationSwitch = useApplyOrganizationSwitch()
  const [pending, setPending] = useState<Action | null>(null)
  const [closed, setClosed] = useState(false)
  const [error, setError] = useState<string | null>(requestId ? null : MISSING_REQUEST_MESSAGE)

  const user = sessionData?.user
  const organizationName = getOrganizationByID(currentOrgId)?.node?.displayName
  const otherOrgId = requestedOrgId && requestedOrgId !== currentOrgId ? requestedOrgId : null
  const requestedOrganizationName = getOrganizationByID(otherOrgId ?? undefined)?.node?.displayName ?? otherOrgId

  const decide = async (decision: Decision) => {
    setPending(decision)
    setError(null)

    try {
      const response = await fetch('/api/auth/cli/authorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id: requestId, approved: decision === 'approve' }),
      })

      const data = await response.json()

      if (response.ok && data.success && isLoopbackUrl(data.redirect_uri)) {
        setClosed(true)
        window.location.assign(data.redirect_uri)
        return
      }

      const consumedMessage = CONSUMED_REQUEST_MESSAGES[response.status]
      setClosed(!!consumedMessage)
      setError(consumedMessage ?? FAILED_DECISION_MESSAGE)
    } catch {
      setError(FAILED_DECISION_MESSAGE)
    } finally {
      setPending(null)
    }
  }

  // switchTo moves the console session into the organization the CLI asked for. An organization that enforces
  // SSO sends the browser to its identity provider first, which returns the user to this same request
  const switchTo = async (organizationId: string) => {
    setPending('switch')
    setError(null)

    try {
      const response = await switchOrganization({ target_organization_id: organizationId })

      if (handleSSORedirect(response, `${window.location.pathname}${window.location.search}`)) {
        return
      }

      if (!response.access_token || !(await applyOrganizationSwitch(organizationId, response))) {
        setError(FAILED_SWITCH_MESSAGE)
      }
    } catch {
      setError(FAILED_SWITCH_MESSAGE)
    }

    setPending(null)
  }

  const actionsDisabled = !requestId || closed || pending !== null

  return (
    <div className="flex h-full w-full min-h-screen justify-center items-center bg-surface-0 dark:bg-dk-surface-0">
      <div className="flex flex-col items-center gap-6 w-full max-w-md px-4 py-12">
        <Logo width={200} height={30} />
        <div className="shadow-md bg-card rounded-lg flex flex-col w-full py-10 px-10 border border-border">
          <div className="flex flex-col items-center text-center mb-6">
            <h2 className="text-lg font-bold">Sign in to the Openlane CLI</h2>
            <p className="text-sm text-muted-foreground mt-1">The Openlane CLI on this computer is asking to sign in as you.</p>
          </div>

          <dl className="flex flex-col gap-3 text-sm mb-6">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Signed in as</dt>
              <dd className="font-medium text-right break-all">{user?.email ?? user?.name}</dd>
            </div>
            {otherOrgId && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Requested organization</dt>
                <dd className="font-medium text-right break-all">{requestedOrganizationName}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{otherOrgId ? 'Current organization' : 'Organization'}</dt>
              <dd className="font-medium text-right break-all">{organizationName}</dd>
            </div>
          </dl>

          {otherOrgId ? (
            <p className="text-sm text-muted-foreground mb-6">
              The CLI asked to sign in to a different organization than the one you are in now. Switch to the requested organization to approve, or deny this request.
            </p>
          ) : (
            <p className="text-sm text-muted-foreground mb-6">Approve only if you started this login from your own terminal. The CLI gets the same access you have in this organization.</p>
          )}

          <div className="flex flex-col gap-3">
            {otherOrgId ? (
              <Button variant="primary" className="w-full flex justify-center items-center h-10" onClick={() => switchTo(otherOrgId)} disabled={actionsDisabled}>
                {pending === 'switch' ? 'Switching…' : 'Switch Organization'}
              </Button>
            ) : (
              <Button variant="primary" className="w-full flex justify-center items-center h-10" onClick={() => decide('approve')} disabled={actionsDisabled}>
                {pending === 'approve' ? 'Approving…' : 'Approve Access'}
              </Button>
            )}
            <Button variant="outline" className="w-full flex justify-center items-center h-10" onClick={() => decide('deny')} disabled={actionsDisabled}>
              {pending === 'deny' ? 'Denying…' : 'Deny Access'}
            </Button>
          </div>

          <FormMessage className="text-center">{error}</FormMessage>
        </div>
      </div>
    </div>
  )
}

const CLIAuthorizePage: React.FC = () => (
  <Suspense>
    <CLIAuthorizeConsent />
  </Suspense>
)

export default CLIAuthorizePage
