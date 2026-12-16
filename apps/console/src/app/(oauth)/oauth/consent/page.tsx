import { Suspense } from 'react'
import type { Metadata } from 'next/types'
import OAuthConsent from '@/components/pages/oauth/consent/oauth-consent'

export const metadata: Metadata = {
  title: 'Authorize application',
  referrer: 'no-referrer',
}

const Page: React.FC = () => (
  <Suspense>
    <OAuthConsent />
  </Suspense>
)

export default Page
