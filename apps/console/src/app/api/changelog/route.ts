import { unstable_cache } from 'next/cache'
import { NextResponse } from 'next/server'
import { OPENLANE_WEBSITE_URL } from '@/constants'
import { auth } from '@/lib/auth/auth'
import { parseChangelogFeed } from '@/lib/changelog/parse-feed'
import type { ChangelogResponse } from '@/types/changelog'

const FEED_URL = `${OPENLANE_WEBSITE_URL}/rss.xml`
const FEED_REVALIDATE_SECONDS = 60 * 60 // 1hr
const FEED_TIMEOUT_MS = 5 * 1000 // 5s
const BROWSER_CACHE_SECONDS = 24 * 60 * 60 // 1 day
const MAX_ENTRIES = 5

const loadLatestEntries = unstable_cache(
  async () => {
    const response = await fetch(FEED_URL, { cache: 'no-store', signal: AbortSignal.timeout(FEED_TIMEOUT_MS) })
    if (!response.ok) throw new Error(`Changelog feed responded with ${response.status}`)

    const entries = parseChangelogFeed(await response.text(), MAX_ENTRIES)
    if (entries.length === 0) throw new Error('Changelog feed has no readable entries')

    return entries
  },
  ['changelog-latest-entries'],
  { revalidate: FEED_REVALIDATE_SECONDS },
)

export const GET = async () => {
  const session = await auth()

  if (!session?.user?.accessToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const entries = await loadLatestEntries()

    return NextResponse.json<ChangelogResponse>({ entries }, { headers: { 'Cache-Control': `private, max-age=${BROWSER_CACHE_SECONDS}` } })
  } catch (error) {
    console.error('Failed to load the changelog feed:', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'Failed to load the changelog' }, { status: 502 })
  }
}
