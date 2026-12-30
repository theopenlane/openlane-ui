import { type NextRequest, NextResponse } from 'next/server'
import { serverSecureFetch } from '@/lib/server/core-fetch'
import { parseAndSetResponseCookies } from '@/lib/auth/utils/parse-response-cookies'

const UNKNOWN_ORGANIZATION_MESSAGE = 'We could not find an organization for this single sign-on link. Check the link or ask your administrator for a new one.'
const SSO_UNAVAILABLE_MESSAGE = 'Single sign-on is not set up for this organization, or its identity provider is not responding. Contact your administrator.'

interface SSOInitiateRequest {
  slug: string
}

// proxies the public, slug-keyed SSO initiation endpoint so the backend's state/nonce/organization_id
// cookies are re-set on the UI origin, allowing the existing /login/sso callback page to complete the flow
export async function POST(request: NextRequest) {
  try {
    const body: SSOInitiateRequest = await request.json()

    if (!body.slug) {
      return NextResponse.json({ error: 'slug is required' }, { status: 400 })
    }

    const ssoData = await serverSecureFetch(`${process.env.API_REST_URL}/v1/orgs/${encodeURIComponent(body.slug)}/sso`, {
      method: 'GET',
    })

    const fetchedData = await ssoData.json()

    if (ssoData.ok && fetchedData.success) {
      const response = NextResponse.json(fetchedData, { status: ssoData.status })

      const responseCookies = ssoData.headers.get('set-cookie')
      if (responseCookies) {
        parseAndSetResponseCookies(response, responseCookies)
      }

      return response
    }

    if (ssoData.status === 404) {
      return NextResponse.json({ success: false, message: UNKNOWN_ORGANIZATION_MESSAGE }, { status: 404 })
    }

    return NextResponse.json({ success: false, message: SSO_UNAVAILABLE_MESSAGE }, { status: ssoData.ok ? 400 : ssoData.status })
  } catch (error) {
    console.error('SSO initiate error:', error)
    return NextResponse.json({ success: false, message: 'Could not start SSO' }, { status: 500 })
  }
}
