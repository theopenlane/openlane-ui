'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { Button } from '@theopenlane/ui/button'
import { useGetCurrentUser } from '@/lib/graphql-hooks/user'
import { resendVerification } from '@/lib/user'

const EmailVerificationBanner = () => {
  const { data: session } = useSession()
  const { data } = useGetCurrentUser(session?.user?.userId)
  const [isSent, setIsSent] = useState(false)

  if (!data?.user || data.user.setting.emailConfirmed) {
    return null
  }

  const handleResend = async () => {
    await resendVerification({ email: data.user.email })
    setIsSent(true)
  }

  return (
    <div role="status" className="flex flex-wrap items-center justify-center gap-3 bg-amber-400 px-4 py-2 text-center text-sm font-medium text-amber-950">
      <span>
        Please verify your email address <strong className="break-all">{data.user.email}</strong>.
      </span>
      {!isSent && (
        <Button variant="outline" className="h-7 px-3 py-0 border-amber-800 text-amber-950 hover:bg-amber-300 hover:text-amber-950 bg-amber-400" onClick={handleResend}>
          Resend verification email
        </Button>
      )}
    </div>
  )
}

export default EmailVerificationBanner
