import { type NextRequest, NextResponse } from 'next/server'
import { coreAPIRequest, HTTP_METHODS } from '@/lib/auth/utils/core-api-request'

// GET /api/oauth/request?request_id=tolq_... loads a pending OAuth authorization request for the consent screen
export async function GET(req: NextRequest) {
  const requestID = req.nextUrl.searchParams.get('request_id') ?? ''

  if (!/^tolq_[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(requestID)) {
    return NextResponse.json({ error: 'Invalid authorization request' }, { status: 400 })
  }

  return coreAPIRequest(`/v1/oauth2/requests/${encodeURIComponent(requestID)}`, HTTP_METHODS.GET, req, 'This authorization request was not found or has expired')
}
