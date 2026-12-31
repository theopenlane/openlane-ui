'use client'

import Script from 'next/script'
import { usePathname, useSearchParams } from 'next/navigation'
import { cloudflareWebAnalyticsToken } from '@repo/dally/auth'
import OfficialOnly from '@/components/shared/official-only/official-only'
import { sanitizeLoginRedirect } from '@/lib/auth/utils/redirect'

const BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js'
const UNTRACKED_PATH = /^\/(orgs|questionnaire)([/?#]|$)/

const CloudflareBeacon = () => {
  const pathname = usePathname()
  const redirectPath = sanitizeLoginRedirect(useSearchParams().get('redirect'))

  if (UNTRACKED_PATH.test(pathname) || UNTRACKED_PATH.test(redirectPath)) {
    return null
  }

  return <Script type="module" src={BEACON_SRC} strategy="lazyOnload" data-cf-beacon={JSON.stringify({ token: cloudflareWebAnalyticsToken })} />
}

const CloudflareWebAnalytics = () => {
  if (!cloudflareWebAnalyticsToken) {
    return null
  }

  return (
    <OfficialOnly strict>
      <CloudflareBeacon />
    </OfficialOnly>
  )
}

export default CloudflareWebAnalytics
