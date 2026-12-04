import { type NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import { setSessionCookie } from '@/lib/auth/utils/set-session-cookie'
import { forwardTfaPendingCookie } from '@/lib/auth/utils/tfa-pending-cookie'
import { serverSecureFetch } from '@/lib/server/core-fetch'

export async function GET(request: NextRequest) {
  const cookies = request.headers.get('cookie')

  const searchParams = request.nextUrl.searchParams
  const token = searchParams.get('token')

  if (!token) {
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

  const fData = await serverSecureFetch(`${process.env.API_REST_URL}/v1/invite?token=${encodeURIComponent(token)}`, {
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
}
