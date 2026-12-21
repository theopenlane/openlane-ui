import { type NextRequest, NextResponse } from 'next/server'
import { getRequestOrigin } from '@/lib/auth/utils/request-origin'

export const GET = (request: NextRequest) => {
  const extensionId = process.env.CHROME_EXTENSION_ID

  if (!extensionId) {
    return new NextResponse(null, { status: 404, headers: { 'Cache-Control': 'no-store' } })
  }

  return NextResponse.json(
    {
      client_id: `${getRequestOrigin(request)}${request.nextUrl.pathname}`,
      client_name: 'Openlane for Chrome',
      redirect_uris: [`https://${extensionId}.chromiumapp.org/`],
      token_endpoint_auth_method: 'none',
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
