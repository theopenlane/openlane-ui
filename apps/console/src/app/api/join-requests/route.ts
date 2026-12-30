import { type NextRequest } from 'next/server'
import { coreAPIRequest, HTTP_METHODS } from '@/lib/auth/utils/core-api-request'
import { withSameOriginGuard } from '@/lib/auth/utils/same-origin'

// records the signed in user's request to join an organization
export const POST = withSameOriginGuard((request: NextRequest) => coreAPIRequest('/v1/join-requests', HTTP_METHODS.POST, request, 'Failed to send your request to join'))
