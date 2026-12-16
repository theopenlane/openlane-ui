import { type NextRequest, NextResponse } from 'next/server'
import { getRequestOrigin } from '@/lib/auth/utils/request-origin'

const CHROME_EXTENSION_ID = 'fppomhmoaekepbikkkeofimhgknfdhdb'

export const GET = (request: NextRequest) =>
  NextResponse.json(
    {
      client_id: `${getRequestOrigin(request)}${request.nextUrl.pathname}`,
      client_name: 'Openlane for Chrome',
      redirect_uris: [`https://${CHROME_EXTENSION_ID}.chromiumapp.org/`],
      token_endpoint_auth_method: 'none',
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
