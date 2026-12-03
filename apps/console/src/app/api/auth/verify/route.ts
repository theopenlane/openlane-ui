import { serverSecureFetch } from '@/lib/server/core-fetch'
import { setPasskeyCookie } from '@/lib/auth/utils/set-passkey-cookie'
import { forwardTfaPendingCookie } from '@/lib/auth/utils/tfa-pending-cookie'
import { type NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const token = searchParams.get('token')

  if (!token) {
    return NextResponse.json({ error: 'Token is required' }, { status: 400 })
  }

  const fData = await serverSecureFetch(`${process.env.API_REST_URL}/v1/verify?token=${encodeURIComponent(token)}`)

  const data = await fData.json()
  const response = NextResponse.json(data, { status: fData.ok ? 200 : fData.status })

  if (fData.ok && data.success) {
    if (data.user_id) {
      await setPasskeyCookie(data.user_id)
    }

    if (data.tfa_required) {
      forwardTfaPendingCookie(response.cookies, fData.headers, data.access_token)
    }
  }

  return response
}
