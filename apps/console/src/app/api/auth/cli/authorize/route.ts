import { type NextRequest } from 'next/server'
import { coreAPIRequest, HTTP_METHODS } from '@/lib/auth/utils/core-api-request'
import { withSameOriginGuard } from '@/lib/auth/utils/same-origin'

const ROUTE = '/v1/cli/authorize/decision'

// forwards the signed-in user's approve or deny decision on a CLI login to the API with their session token
export const POST = withSameOriginGuard((request: NextRequest) => coreAPIRequest(ROUTE, HTTP_METHODS.POST, request, 'Failed to record the CLI login decision'))
