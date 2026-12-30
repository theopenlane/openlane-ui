'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Logo } from '@theopenlane/ui/logo'
import { buildConfirmLoginRedirect, buildTfaRedirect } from '@/lib/auth/utils/redirect'
import { setDirectOAuthCookie } from '@/lib/auth/utils/direct-oauth'
import { buildInvitePath } from '@/lib/auth/utils/invite-path'
import { useApplyOrganizationSwitch } from '@/hooks/useApplyOrganizationSwitch'
import { useNotification } from '@/hooks/useNotification'
import { acceptOrganizationInvite } from '@/lib/user'
import Link from 'next/link'
import { Button } from '@theopenlane/ui/button'

export const InviteAccepter = () => {
  const searchParams = useSearchParams()
  const token = searchParams?.get('token')
  const { data: session, status } = useSession()
  const { push, replace } = useRouter()
  const applyOrganizationSwitch = useApplyOrganizationSwitch()
  const { errorNotification } = useNotification()
  const [step, setStep] = useState<'idle' | 'accepting' | 'failed'>('idle')

  useEffect(() => {
    if (status !== 'unauthenticated') {
      return
    }

    const email = searchParams?.get('email')

    // route on the invite link's account hint: new users to signup, existing users to login
    const destination = searchParams?.get('new') === 'true' ? 'signup' : 'login'

    const params = new URLSearchParams()
    if (token) params.set('token', token)
    if (email) params.set('email', email)
    const query = params.toString()

    push(`/${destination}${query ? `?${query}` : ''}`)
  }, [status, token, push, searchParams])

  const accept = async () => {
    if (!token || !session || step !== 'idle') return

    setStep('accepting')

    try {
      const accepted = await acceptOrganizationInvite(token)

      if (!accepted.success) {
        setStep('failed')
        return
      }

      if (accepted.needs_login) {
        replace(buildConfirmLoginRedirect(buildInvitePath(token)))
        return
      }

      if (accepted.needs_sso) {
        setDirectOAuthCookie()

        const params = new URLSearchParams({ email: session.user?.email ?? '', organization_id: accepted.joined_org_id ?? '' })
        replace(`/login/sso/enforce?${params}`)
        return
      }

      if (accepted.tfa_required) {
        replace(buildTfaRedirect())
        return
      }

      if (!accepted.access_token || !accepted.joined_org_id) {
        throw new Error('Accepting the invitation did not return a session')
      }

      await applyOrganizationSwitch(accepted.joined_org_id, accepted)
      replace('/')
    } catch {
      errorNotification({ title: 'Unable to accept the invitation', description: 'Please try again.' })
      setStep('idle')
    }
  }

  return (
    <main className="flex flex-col min-h-screen w-full items-center justify-center dark:bg-dk-surface-0 bg-surface-0">
      <div className="flex flex-col justify-center mx-auto w-full p-6 sm:w-1/3 h-full relative">
        <div className="mx-auto mb-6">
          <Logo width={200} />
        </div>

        {status === 'authenticated' && token && step === 'idle' && (
          <div className="text-center mt-4">
            <h2 className="text-xl font-semibold">You have been invited to join an organization</h2>
            <p className="mt-2 text-sm">Accepting adds your account to the organization that sent this invitation.</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button onClick={accept}>Accept invitation</Button>
              <Link href="/dashboard">
                <Button variant="secondary">Not now</Button>
              </Link>
            </div>
          </div>
        )}

        {step === 'accepting' && <h1 className="text-3xl text-center mt-4 animate-pulse">Accepting invite...</h1>}

        {step === 'failed' && (
          <div className="text-center mt-4">
            <h2 className="text-xl font-semibold text-red-600">Invite not found</h2>
            <p className="mt-2 text-sm">Looks like that invite link’s invalid or expired. Reach out to the person who sent it and ask them to send you a new one.</p>
            <Link href="/dashboard" className="mt-4 block">
              <Button>Go to Dashboard</Button>
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}
