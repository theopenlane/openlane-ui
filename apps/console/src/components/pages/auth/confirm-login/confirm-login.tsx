'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { signIn, useSession } from 'next-auth/react'
import Link from 'next/link'
import { Button } from '@theopenlane/ui/button'
import { FormMessage } from '@theopenlane/ui/form'
import { GoogleIcon } from '@theopenlane/ui/icons/google'
import { Label } from '@theopenlane/ui/label'
import { Logo } from '@theopenlane/ui/logo'
import { PasswordInput } from '@theopenlane/ui/password-input'
import Github from '@/assets/Github'
import { loginStyles } from '@/components/pages/auth/login/login.styles'
import { pageStyles } from '@/app/(auth)/login/page.styles'
import { useApplyOrganizationSwitch } from '@/hooks/useApplyOrganizationSwitch'
import { setConfirmLoginCookie, setConfirmLoginResumeCookie, takeConfirmLoginResume } from '@/lib/auth/utils/confirm-login'
import { buildConfirmLoginRedirect, buildTfaRedirect, sanitizeLoginRedirect } from '@/lib/auth/utils/redirect'
import { handleSSORedirect, switchOrganization } from '@/lib/user'

const CONFIRM_FAILED_MESSAGE = 'We could not confirm your password. Please try again.'
const SWITCH_FAILED_MESSAGE = 'Your account was confirmed, but we could not switch organizations. Please try again.'
const SESSION_MISSING_MESSAGE = 'Your session has expired. Please sign in again.'

type SocialProvider = 'google' | 'github'

export default function ConfirmLoginComponent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data: session, update } = useSession()
  const applyOrganizationSwitch = useApplyOrganizationSwitch()
  const [error, setError] = useState(searchParams?.get('error') ?? '')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const resumedRef = useRef(false)
  const { form, input } = loginStyles()
  const { content, logo } = pageStyles()

  const redirect = sanitizeLoginRedirect(searchParams?.get('redirect'), '/dashboard')
  const organizationId = searchParams?.get('organization_id') ?? undefined
  const confirmLoginPath = buildConfirmLoginRedirect(redirect, organizationId)
  const hasUrlError = !!searchParams?.get('error')

  useEffect(() => {
    if (hasUrlError) {
      router.replace(confirmLoginPath)
    }
  }, [hasUrlError, confirmLoginPath, router])

  // enters the organization the user was switching into, then returns them to where they were
  const finish = useCallback(async () => {
    try {
      if (organizationId) {
        const switchResponse = await switchOrganization({ target_organization_id: organizationId })

        if (handleSSORedirect(switchResponse, redirect)) {
          return
        }

        if (!switchResponse.access_token || !(await applyOrganizationSwitch(organizationId, switchResponse))) {
          setError(SWITCH_FAILED_MESSAGE)
          return
        }
      }

      window.location.assign(redirect)
    } catch {
      setError(SWITCH_FAILED_MESSAGE)
    }
  }, [organizationId, redirect, applyOrganizationSwitch])

  // a confirmation finished elsewhere, by social login or a second factor, returns here with the session already reissued
  useEffect(() => {
    if (!session || resumedRef.current) {
      return
    }

    resumedRef.current = true

    if (takeConfirmLoginResume()) {
      finish()
    }
  }, [session, finish])

  const confirmPassword = async (password: FormDataEntryValue | null): Promise<boolean> => {
    if (!session) {
      setError(SESSION_MISSING_MESSAGE)
      return false
    }

    try {
      const confirmResponse = await fetch('/api/auth/confirm-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })

      const reissued = await confirmResponse.json()

      if (!confirmResponse.ok) {
        setError(CONFIRM_FAILED_MESSAGE)
        return false
      }

      if (reissued.tfa_enabled && !reissued.access_token) {
        setConfirmLoginResumeCookie(confirmLoginPath)
        window.location.assign(buildTfaRedirect())
        return false
      }

      await update({ user: { ...session.user, accessToken: reissued.access_token, refreshToken: reissued.refresh_token } })

      return true
    } catch {
      setError(CONFIRM_FAILED_MESSAGE)
      return false
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    if (await confirmPassword(new FormData(e.currentTarget).get('password'))) {
      await finish()
    }

    setIsSubmitting(false)
  }

  const confirmWithProvider = async (provider: SocialProvider) => {
    setConfirmLoginCookie(confirmLoginPath)

    await signIn(provider, { redirectTo: confirmLoginPath })
  }

  return (
    <div className={content()}>
      <div className={logo()}>
        <Logo width={300} theme="light" />
      </div>
      <div className="flex flex-col mt-2 justify-start">
        <form onSubmit={handleSubmit} className={form()}>
          <hr />
          <span>
            <p className="text-xl text-logo-dark font-medium mb-2 text-left">Confirm it&apos;s you</p>
            <p className="text-sm text-logo-dark text-left mb-4">
              You signed in through your organization&apos;s single sign-on. Confirm with your own Openlane password or social login to continue to another organization.
            </p>
          </span>
          <div className={input()}>
            <Label htmlFor="password" className="text-logo-dark">
              Password*
            </Label>
            <PasswordInput
              id="password"
              name="password"
              required
              variant="light"
              placeholder="Enter your password"
              autoComplete="current-password"
              className="!border-neutral-300 dark:!border-neutral-300 text-logo-dark"
            />
          </div>
          <Button type="submit" className="mt-2 w-full" disabled={isSubmitting}>
            Continue
          </Button>
          {error && <FormMessage className="mt-2">{error}</FormMessage>}
        </form>
        <div className="mt-4 flex flex-col gap-2">
          <Button variant="secondary" type="button" icon={<GoogleIcon />} iconPosition="left" onClick={() => confirmWithProvider('google')} disabled={isSubmitting}>
            Confirm with Google
          </Button>
          <Button variant="secondary" type="button" icon={<Github className="text-input-text" />} iconPosition="left" onClick={() => confirmWithProvider('github')} disabled={isSubmitting}>
            Confirm with GitHub
          </Button>
        </div>
        <p className="mt-4 text-sm text-logo-dark">No password or social login yet? Sign out, then use &quot;Forgot password&quot; on the login page to set one.</p>
        <Link href="/dashboard" className="mt-4 text-sm text-logo-dark underline">
          Stay in the current organization
        </Link>
      </div>
    </div>
  )
}
