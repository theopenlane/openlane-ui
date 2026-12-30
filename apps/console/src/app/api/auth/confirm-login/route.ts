import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import { setSessionCookie } from '@/lib/auth/utils/set-session-cookie'
import { forwardTfaPendingCookie } from '@/lib/auth/utils/tfa-pending-cookie'
import { withSameOriginGuard } from '@/lib/auth/utils/same-origin'
import { serverSecureFetch } from '@/lib/server/core-fetch'

// confirms the signed in user with their own password and returns the reissued session
export const POST = withSameOriginGuard(async (request: Request) => {
  const session = await auth()
  const token = session?.user?.accessToken

  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { password } = await request.json()
  const cookies = request.headers.get('cookie')

  const fData = await serverSecureFetch(`${process.env.API_REST_URL}/v1/login/confirm`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(cookies ? { cookie: cookies } : {}),
    },
    body: JSON.stringify({ password }),
  })

  const fetchedData = await fData.json()
  const response = NextResponse.json(fetchedData, { status: fData.ok ? 200 : fData.status })

  if (!fData.ok) {
    return response
  }

  if (fetchedData.tfa_enabled && !fetchedData.access_token) {
    forwardTfaPendingCookie(response.cookies, fData.headers)
  } else if (fetchedData.session) {
    await setSessionCookie(fetchedData.session)
  }

  return response
})
