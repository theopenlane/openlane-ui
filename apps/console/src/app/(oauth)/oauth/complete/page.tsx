import { Suspense } from 'react'
import type { Metadata } from 'next/types'
import OAuthComplete from '@/components/pages/oauth/complete/oauth-complete'

export const metadata: Metadata = {
  title: 'Finish connecting',
  referrer: 'no-referrer',
}

const Page: React.FC = () => (
  <Suspense>
    <OAuthComplete />
  </Suspense>
)

export default Page
