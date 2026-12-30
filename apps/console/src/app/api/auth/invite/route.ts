import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth/auth'
import { withSameOriginGuard } from '@/lib/auth/utils/same-origin'
import { setSessionCookie } from '@/lib/auth/utils/set-session-cookie'
import { forwardTfaPendingCookie } from '@/lib/auth/utils/tfa-pending-cookie'
import { serverSecureFetch } from '@/lib/server/core-fetch'

const acceptInviteSchema = z.object({ token: z.string().min(1) })

export const POST = withSameOriginGuard(async (request: Request) => {
  const cookies = request.headers.get('cookie')

  const body = acceptInviteSchema.safeParse(await request.json().catch(() => null))

  if (!body.success) {
    return NextResponse.json({ error: 'Token is required' }, { status: 400 })
  }

  const session = await auth()
  const accessToken = session?.user?.accessToken

  const headers: HeadersInit = {}

  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`
  }

  if (cookies) {
    headers['cookie'] = cookies
  }

  const fData = await serverSecureFetch(`${process.env.API_REST_URL}/v1/invite?token=${encodeURIComponent(body.data.token)}`, {
    method: 'GET',
    headers,
  })

  const fetchedData = await fData.json()
  const response = NextResponse.json(fetchedData, { status: fData.ok ? 200 : fData.status })

  if (fData.ok && fetchedData.success && !fetchedData.needs_sso) {
    if (fetchedData.tfa_required) {
      forwardTfaPendingCookie(response.cookies, fData.headers, fetchedData.access_token)
    } else if (fetchedData.session) {
      await setSessionCookie(fetchedData.session)
    }
  }

  return response
})
