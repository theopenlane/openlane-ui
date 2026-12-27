import { type NextRequest, NextResponse } from 'next/server'
import { GET_ALL_TRUST_CENTERS } from '@repo/codegen/query/trust-center'
import { type GetTrustCenterQuery } from '@repo/codegen/src/schema'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { queryGraphqlServer } from '@/lib/server/fetch-graphql'
import { getServerCredentials } from '@/lib/server/server-credentials'
import { getTrustCenterStatus } from '@/lib/server/trust-center-status'
import { type TTrustCenterStatusResponse } from '@/types/trust-center-status'

export const GET = async (request: NextRequest) => {
  const credentials = await getServerCredentials()
  if (!credentials) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const data = await queryGraphqlServer<GetTrustCenterQuery>(GET_ALL_TRUST_CENTERS, {}, credentials.accessToken, credentials.sessionCookie)
  if (!data) {
    return NextResponse.json({ error: 'Failed to load trust center' }, { status: 502 })
  }

  const id = request.nextUrl.searchParams.get('id')
  const trustCenter = getNodes(data.trustCenters).find((node) => node.id === id)
  if (!trustCenter) {
    return NextResponse.json({ error: 'Trust center not found' }, { status: 404 })
  }

  return NextResponse.json<TTrustCenterStatusResponse>(await getTrustCenterStatus(trustCenter))
}
