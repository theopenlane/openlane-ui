'use client'

import { useInsecureCookies } from '@repo/dally/auth'
import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useSearchParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Logo } from '@theopenlane/ui/logo'
import { buildConfirmLoginRedirect, buildTfaRedirect } from '@/lib/auth/utils/redirect'
import { useAcceptOrganizationInvite } from '../../../lib/user'
import Link from 'next/link'
import { Button } from '@theopenlane/ui/button'

export const InviteAccepter = () => {
  const searchParams = useSearchParams()
  const token = searchParams?.get('token')
  const { data: session, update, status } = useSession()
  const { push, replace } = useRouter()
  const queryClient = useQueryClient()

  const hasUpdatedRef = useRef(false)
  const [enabled, setEnabled] = useState(false)

  const { isLoading, verified } = useAcceptOrganizationInvite(token ?? null, enabled)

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

  useEffect(() => {
    if (hasUpdatedRef.current || !verified?.success || !session) return

    hasUpdatedRef.current = true

    if (verified.needs_login) {
      replace(buildConfirmLoginRedirect(`/invite?token=${encodeURIComponent(token ?? '')}`))
      return
    }

    if (verified.needs_sso) {
      const expires = new Date(Date.now() + 5 * 60 * 1000).toUTCString()
      document.cookie = `direct_oauth=true; path=/; expires=${expires}; SameSite=Lax${useInsecureCookies ? '' : '; Secure'}`

      const params = new URLSearchParams({ email: session.user?.email ?? '', organization_id: verified.joined_org_id })
      replace(`/login/sso/enforce?${params}`)
      return
    }

    if (verified.tfa_required) {
      replace(buildTfaRedirect())
      return
    }

    update({
      ...session,
      user: {
        ...session.user,
        accessToken: verified?.access_token,
        refreshToken: verified?.refresh_token,
        organization: verified?.joined_org_id,
        isOnboarding: false,
      },
    }).then(() => {
      queryClient.clear()
      replace('/')
    })
  }, [verified, session, update, queryClient, replace, token])

  const showError = verified && !verified.success

  return (
    <main className="flex flex-col min-h-screen w-full items-center justify-center dark:bg-dk-surface-0 bg-surface-0">
      <div className="flex flex-col justify-center mx-auto w-full p-6 sm:w-1/3 h-full relative">
        <div className="mx-auto mb-6">
          <Logo width={200} />
        </div>

        {status === 'authenticated' && token && !enabled && (
          <div className="text-center mt-4">
            <h2 className="text-xl font-semibold">You have been invited to join an organization</h2>
            <p className="mt-2 text-sm">Accepting adds your account to the organization that sent this invitation.</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button onClick={() => setEnabled(true)}>Accept invitation</Button>
              <Link href="/dashboard">
                <Button variant="secondary">Not now</Button>
              </Link>
            </div>
          </div>
        )}

        {isLoading && <h1 className="text-3xl text-center mt-4 animate-pulse">Accepting invite...</h1>}

        {showError && (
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
