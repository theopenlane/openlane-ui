'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Button } from '@repo/ui/button'
import { Logo } from '@repo/ui/logo'
import { FormMessage } from '@repo/ui/form'
import { useOrganization } from '@/hooks/useOrganization'
import { isLoopbackUrl } from '@/lib/auth/utils/loopback'

const MISSING_REQUEST_MESSAGE = 'This login link is missing its request. Run the login command in your terminal again.'
const EXPIRED_REQUEST_MESSAGE = 'This login request expired or was already used. Run the login command in your terminal again.'
const FAILED_DECISION_MESSAGE = 'We could not record your decision. Try again, or run the login command in your terminal again.'

type Decision = 'approve' | 'deny'

// CLIAuthorizeConsent is the consent screen for a browser-based CLI login. The signed-in user approves or
// denies the request, and the browser is then sent to the address the CLI is listening on to finish there
const CLIAuthorizeConsent: React.FC = () => {
  const requestId = useSearchParams()?.get('request')
  const { data: sessionData } = useSession()
  const { currentOrgId, getOrganizationByID } = useOrganization()
  const [pending, setPending] = useState<Decision | null>(null)
  const [closed, setClosed] = useState(false)
  const [error, setError] = useState<string | null>(requestId ? null : MISSING_REQUEST_MESSAGE)

  const user = sessionData?.user
  const organizationName = getOrganizationByID(currentOrgId)?.node?.displayName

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

      // the API consumes a request on its first decision and rejects unknown or expired ones the same way
      const requestIsGone = response.status === 400
      setClosed(requestIsGone)
      setError(requestIsGone ? EXPIRED_REQUEST_MESSAGE : FAILED_DECISION_MESSAGE)
    } catch {
      setError(FAILED_DECISION_MESSAGE)
    } finally {
      setPending(null)
    }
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
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Organization</dt>
              <dd className="font-medium text-right break-all">{organizationName}</dd>
            </div>
          </dl>

          <p className="text-sm text-muted-foreground mb-6">Approve only if you started this login from your own terminal. The CLI gets the same access you have in this organization.</p>

          <div className="flex flex-col gap-3">
            <Button variant="primary" className="w-full flex justify-center items-center h-10" onClick={() => decide('approve')} disabled={actionsDisabled}>
              {pending === 'approve' ? 'Approving…' : 'Approve Access'}
            </Button>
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
