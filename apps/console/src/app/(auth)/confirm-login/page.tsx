import React, { Suspense } from 'react'
import { cookies } from 'next/headers'
import { LoaderCircle } from 'lucide-react'
import ConfirmLoginComponent from '@/components/pages/auth/confirm-login/confirm-login'
import { CONFIRM_LOGIN_RESUME_COOKIE_NAME, parseConfirmLoginPath } from '@/lib/auth/utils/confirm-login'
import { type Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Confirm your account',
}

const ConfirmLoginPage = async () => {
  const cookieStore = await cookies()
  const isResuming = !!parseConfirmLoginPath(cookieStore.get(CONFIRM_LOGIN_RESUME_COOKIE_NAME)?.value)

  return (
    <Suspense fallback={<LoaderCircle className="animate-spin" size={20} />}>
      <ConfirmLoginComponent isResuming={isResuming} />
    </Suspense>
  )
}

export default ConfirmLoginPage
