'use client'

import { Suspense, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Button } from '@repo/ui/button'
import { Logo } from '@repo/ui/logo'
import { FormMessage } from '@repo/ui/form'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { useOrganization } from '@/hooks/useOrganization'
import { useApplyOrganizationSwitch } from '@/hooks/useApplyOrganizationSwitch'
import { isLoopbackUrl } from '@/lib/auth/utils/loopback'
import { handleSSORedirect, switchOrganization } from '@/lib/user'

const MISSING_REQUEST_MESSAGE = 'This login link is missing its request. Run the login command in your terminal again.'
const EXPIRED_REQUEST_MESSAGE = 'This login request expired or was already used. Run the login command in your terminal again.'
const WRONG_ORGANIZATION_MESSAGE = 'This login request was for a different organization. Run the login command in your terminal again.'
const SIGNED_OUT_MESSAGE = 'Your session has ended. Reload this page to sign in again.'
const FAILED_DECISION_MESSAGE = 'We could not record your decision. Try again, or run the login command in your terminal again.'
const FAILED_SWITCH_MESSAGE = 'We could not switch to the requested organization. Check that you are a member of it, or deny this request.'

const TERMINAL_STATUS_MESSAGES: Record<number, string> = {
  400: EXPIRED_REQUEST_MESSAGE,
  401: SIGNED_OUT_MESSAGE,
  403: WRONG_ORGANIZATION_MESSAGE,
}

interface CLIAuthorizeDecisionResponse {
  success?: boolean
  redirect_uri?: string
}

type Decision = 'approve' | 'deny'
type Action = Decision | 'switch'

const DetailRow = ({ label, value, loading }: { label: string; value?: string | null; loading: boolean }) => (
  <div className="flex justify-between gap-4">
    <dt className="text-muted-foreground">{label}</dt>
    {loading ? <Skeleton className="h-5 w-full max-w-[160px] rounded" /> : <dd className="font-medium text-right break-all">{value}</dd>}
  </div>
)

const CLIAuthorizeConsent: React.FC = () => {
  const searchParams = useSearchParams()
  const requestId = searchParams?.get('request')
  const requestedOrgId = searchParams?.get('organization_id')
  const { data: sessionData } = useSession()
  const { currentOrgId, allOrgs, getOrganizationByID, isLoadingOrganizations } = useOrganization()
  const applyOrganizationSwitch = useApplyOrganizationSwitch()
  const inFlightRef = useRef(false)
  const [pending, setPending] = useState<Action | null>(null)
  const [closed, setClosed] = useState(false)
  const [error, setError] = useState<string | null>(requestId ? null : MISSING_REQUEST_MESSAGE)

  const user = sessionData?.user
  const organizationName = getOrganizationByID(currentOrgId)?.node?.displayName
  const otherOrgId = requestedOrgId && requestedOrgId !== currentOrgId ? requestedOrgId : null
  const requestedOrganization = getOrganizationByID(otherOrgId ?? undefined)
  const isKnownNonMember = !!otherOrgId && !isLoadingOrganizations && allOrgs.length > 0 && !requestedOrganization
  const canSwitch = !!otherOrgId && !isLoadingOrganizations && !isKnownNonMember

  const runExclusive = async (action: Action, run: () => Promise<void>) => {
    if (inFlightRef.current) {
      return
    }

    inFlightRef.current = true
    setPending(action)
    setError(null)

    try {
      await run()
    } finally {
      inFlightRef.current = false
      setPending(null)
    }
  }

  const decide = (decision: Decision) =>
    runExclusive(decision, async () => {
      try {
        const response = await fetch('/api/auth/cli/authorize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ request_id: requestId, approved: decision === 'approve' }),
        })

        const data: CLIAuthorizeDecisionResponse = await response.json()

        if (response.ok && data.success) {
          setClosed(true)

          if (isLoopbackUrl(data.redirect_uri)) {
            window.location.assign(data.redirect_uri)
          } else {
            setError(EXPIRED_REQUEST_MESSAGE)
          }

          return
        }

        const terminalMessage = TERMINAL_STATUS_MESSAGES[response.status]
        setClosed(!!terminalMessage)
        setError(terminalMessage ?? FAILED_DECISION_MESSAGE)
      } catch {
        setError(FAILED_DECISION_MESSAGE)
      }
    })

  const switchTo = (organizationId: string) =>
    runExclusive('switch', async () => {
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
    })

  const actionsDisabled = !requestId || closed || pending !== null

  const renderExplanation = () => {
    if (!otherOrgId) {
      return 'Approve only if you started this login from your own terminal. The CLI gets the same access you have in this organization.'
    }

    if (isKnownNonMember) {
      return 'The CLI asked to sign in to an organization you are not a member of. Deny this request, or ask an owner of that organization to invite you.'
    }

    return 'The CLI asked to sign in to a different organization than the one you are in now. Switch to the requested organization to approve, or deny this request.'
  }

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
            <DetailRow label="Signed in as" value={user?.email ?? user?.name} loading={!user} />
            {otherOrgId && <DetailRow label="Requested organization" value={requestedOrganization?.node?.displayName ?? otherOrgId} loading={isLoadingOrganizations} />}
            <DetailRow label={otherOrgId ? 'Current organization' : 'Organization'} value={organizationName} loading={isLoadingOrganizations} />
          </dl>

          <p className="text-sm text-muted-foreground mb-6">{renderExplanation()}</p>

          <div className="flex flex-col gap-3">
            {otherOrgId ? (
              <Button variant="primary" className="w-full flex justify-center items-center h-10" onClick={() => switchTo(otherOrgId)} disabled={actionsDisabled || !canSwitch}>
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
