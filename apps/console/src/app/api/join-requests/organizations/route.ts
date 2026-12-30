import { coreAPIRequest, HTTP_METHODS } from '@/lib/auth/utils/core-api-request'

// lists the organizations that accept requests to join from the signed in user's email domain
export const GET = async () => {
  return coreAPIRequest('/v1/join-requests/organizations', HTTP_METHODS.GET, undefined, 'Failed to load organizations you can ask to join')
}
