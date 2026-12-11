import { type NextRequest, NextResponse } from 'next/server'
import { coreAPIRequest, HTTP_METHODS } from '@/lib/auth/utils/core-api-request'
import { isOAuthRequestId } from '@/lib/oauth/request-id'

export const GET = async (request: NextRequest) => {
  const requestId = request.nextUrl.searchParams.get('request_id')

  if (!isOAuthRequestId(requestId)) {
    return NextResponse.json({ error: 'Invalid authorization request' }, { status: 400 })
  }

  return coreAPIRequest(`/v1/oauth2/requests/${encodeURIComponent(requestId)}`, HTTP_METHODS.GET, undefined, 'Failed to load the authorization request')
}
