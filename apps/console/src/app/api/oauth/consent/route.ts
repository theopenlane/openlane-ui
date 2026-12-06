import { type NextRequest } from 'next/server'
import { coreAPIRequest, HTTP_METHODS } from '@/lib/auth/utils/core-api-request'

// POST /api/oauth/consent records the user's approve or deny decision for an OAuth application
export async function POST(req: NextRequest) {
  return coreAPIRequest('/v1/oauth2/consent', HTTP_METHODS.POST, req, 'Could not complete the authorization')
}
