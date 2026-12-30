'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { signIn, useSession } from 'next-auth/react'
import Link from 'next/link'
import { LoaderCircle } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { FormMessage } from '@theopenlane/ui/form'
import { GoogleIcon } from '@theopenlane/ui/icons/google'
import { Label } from '@theopenlane/ui/label'
import { Logo } from '@theopenlane/ui/logo'
import { PasswordInput } from '@theopenlane/ui/password-input'
import Github from '@/assets/Github'
import { loginStyles } from '@/components/pages/auth/login/login.styles'
import { pageStyles } from '@/app/(auth)/login/page.styles'
import { PROFILE_ROUTE } from '@/constants'
import { usePageRestored } from '@/hooks/usePageRestored'
import { useSignOut } from '@/hooks/useSignOut'
import { switchFailureMessage, TFA_REQUIRED_TO_SWITCH_MESSAGE, useSwitchOrganization } from '@/hooks/useSwitchOrganization'
import { clearConfirmLoginResume, readConfirmLoginResume, setConfirmLoginCookie, setConfirmLoginResumeCookie } from '@/lib/auth/utils/confirm-login'
import { buildConfirmLoginRedirect, buildLoginRedirect, buildTfaRedirect, sanitizeLoginRedirect } from '@/lib/auth/utils/redirect'

const CONFIRM_FAILED_MESSAGE = 'We could not confirm your password. Please try again.'
const SWITCH_FAILED_MESSAGE = 'Your account was confirmed, but we could not switch organizations. Please try again.'
const SESSION_MISSING_MESSAGE = 'Your session has expired. Please sign in again.'
const GENERAL_FAILED_MESSAGE = 'We could not confirm your account right now. Please try again.'
const PROVIDER_FAILED_MESSAGE = 'We could not open that provider. Please try again.'

const CONFIRM_ERROR_MESSAGES: Record<number, string | undefined> = {
  400: CONFIRM_FAILED_MESSAGE,
  401: SESSION_MISSING_MESSAGE,
}

type SocialProvider = 'google' | 'github'

type Phase = 'form' | 'submitting' | 'finishing'

type ConfirmLoginProps = {
  isResuming: boolean
}

const ConfirmLoginComponent = ({ isResuming }: ConfirmLoginProps) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data: session, status, update } = useSession()
  const switchOrganization = useSwitchOrganization()
  const signOut = useSignOut()
  const [error, setError] = useState(searchParams?.get('error') ?? '')
  const [phase, setPhase] = useState<Phase>(isResuming ? 'finishing' : 'form')
  const resumedRef = useRef(false)
  const { form, input } = loginStyles()
  const { content, logo } = pageStyles()

  const redirect = sanitizeLoginRedirect(searchParams?.get('redirect'), '/dashboard')
  const organizationId = searchParams?.get('organization_id') ?? undefined
  const confirmLoginPath = buildConfirmLoginRedirect(redirect, organizationId)
  const hasUrlError = !!searchParams?.get('error')
  const isBusy = phase !== 'form'

  useEffect(() => {
    if (hasUrlError) {
      router.replace(confirmLoginPath)
    }
  }, [hasUrlError, confirmLoginPath, router])

  usePageRestored(() => setPhase('form'))

  const showForm = useCallback((message: string) => {
    setError(message)
    setPhase('form')
  }, [])

  const startSubmitting = () => {
    setError('')
    setPhase('submitting')
  }

  const finish = useCallback(async () => {
    if (organizationId) {
      const outcome = await switchOrganization(organizationId, redirect)

      if (outcome.status === 'redirected') {
        return
      }

      if (outcome.status === 'failed') {
        showForm(switchFailureMessage(outcome, SWITCH_FAILED_MESSAGE))
        return
      }
    }

    window.location.assign(redirect)
  }, [organizationId, redirect, switchOrganization, showForm])

  useEffect(() => {
    if (status === 'loading' || resumedRef.current) {
      return
    }

    resumedRef.current = true

    const hasMarker = readConfirmLoginResume() !== null
    clearConfirmLoginResume()

    if (!isResuming) {
      return
    }

    if (!hasMarker) {
      setPhase('form')
      return
    }

    if (status === 'unauthenticated') {
      showForm(SESSION_MISSING_MESSAGE)
      return
    }

    finish()
  }, [status, isResuming, finish, showForm])

  const confirmPassword = async (password: FormDataEntryValue | null): Promise<void> => {
    if (!session) {
      showForm(SESSION_MISSING_MESSAGE)
      return
    }

    try {
      const confirmResponse = await fetch('/api/auth/confirm-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })

      if (!confirmResponse.ok) {
        showForm(CONFIRM_ERROR_MESSAGES[confirmResponse.status] ?? GENERAL_FAILED_MESSAGE)
        return
      }

      const reissued = await confirmResponse.json()

      setPhase('finishing')

      if (reissued.tfa_enabled && !reissued.access_token) {
        setConfirmLoginResumeCookie(confirmLoginPath)
        window.location.assign(buildTfaRedirect())
        return
      }

      const updated = await update({ user: { accessToken: reissued.access_token, refreshToken: reissued.refresh_token } })

      if (!updated) {
        showForm(GENERAL_FAILED_MESSAGE)
        return
      }

      await finish()
    } catch {
      showForm(GENERAL_FAILED_MESSAGE)
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    startSubmitting()

    await confirmPassword(new FormData(e.currentTarget).get('password'))
  }

  const confirmWithProvider = async (provider: SocialProvider) => {
    startSubmitting()
    setConfirmLoginCookie(confirmLoginPath)

    try {
      await signIn(provider, { redirectTo: confirmLoginPath })
    } catch {
      showForm(PROVIDER_FAILED_MESSAGE)
    }
  }

  if (phase === 'finishing') {
    return (
      <div className={content()}>
        <div className={logo()}>
          <Logo width={300} theme="light" />
        </div>
        <div role="status" aria-live="polite" className="flex flex-col items-center gap-4 text-logo-dark">
          <LoaderCircle className="animate-spin" size={28} aria-hidden="true" />
          <p className="text-sm">Confirming your account…</p>
        </div>
      </div>
    )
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
          <Button type="submit" className="mt-2 w-full" disabled={isBusy}>
            Continue
          </Button>
          {error && (
            <FormMessage className="mt-2">
              {error}
              {error === TFA_REQUIRED_TO_SWITCH_MESSAGE && (
                <>
                  {' '}
                  <Link href={PROFILE_ROUTE} className="underline">
                    Open profile
                  </Link>
                </>
              )}
            </FormMessage>
          )}
        </form>
        <div className="mt-4 flex flex-col gap-2">
          <Button variant="secondary" type="button" icon={<GoogleIcon />} iconPosition="left" onClick={() => confirmWithProvider('google')} disabled={isBusy}>
            Confirm with Google
          </Button>
          <Button variant="secondary" type="button" icon={<Github className="text-input-text" />} iconPosition="left" onClick={() => confirmWithProvider('github')} disabled={isBusy}>
            Confirm with GitHub
          </Button>
        </div>
        <p className="mt-4 text-sm text-logo-dark">
          No password or social login yet?{' '}
          <Button type="button" variant="link" className="inline font-normal text-logo-dark underline" disabled={isBusy} onClick={() => signOut({ redirectTo: buildLoginRedirect() })}>
            Sign out
          </Button>
          , then use &quot;Forgot password&quot; on the login page to set one.
        </p>
        <Link href="/dashboard" className="mt-4 text-sm text-logo-dark underline">
          Stay in the current organization
        </Link>
      </div>
    </div>
  )
}

export default ConfirmLoginComponent
