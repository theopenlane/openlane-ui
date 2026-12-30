import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import { withSameOriginGuard } from '@/lib/auth/utils/same-origin'
import { setSessionCookie } from '@/lib/auth/utils/set-session-cookie'
import { csrfHeader } from '@repo/dally/auth'
import { getCSRFCookie } from '@/lib/auth/utils/set-csrf-cookie'
import { parseAndSetResponseCookies } from '@/lib/auth/utils/parse-response-cookies'
import { coreFetch } from '@/lib/server/core-fetch'

export const POST = withSameOriginGuard(async (request: Request) => {
  const session = await auth()
  const token = session?.user?.accessToken

  if (!token) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const bodyData = await request.json()
  const cookies = request.headers.get('cookie')

  const headers: HeadersInit = {
    'content-type': 'application/json',
    Authorization: `Bearer ${token}`,
  }

  if (cookies) {
    headers['cookie'] = cookies
  }

  const csrfToken = await getCSRFCookie(cookies)
  if (csrfToken) {
    headers[csrfHeader] = csrfToken
  }

  const fData = await coreFetch(`${process.env.API_REST_URL}/v1/switch`, {
    method: 'POST',
    headers,
    body: JSON.stringify(bodyData),
    credentials: 'include',
  })

  const fetchedData = await fData.json()

  if (fData.ok) {
    if (fetchedData.session) {
      await setSessionCookie(fetchedData.session)
    }

    const response = NextResponse.json(fetchedData, { status: 200 })

    const responseCookies = fData.headers.get('set-cookie')
    if (responseCookies) {
      parseAndSetResponseCookies(response, responseCookies)
    }

    return response
  }

  return NextResponse.json(fetchedData, { status: fData.status })
})
