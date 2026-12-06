import React, { Suspense } from 'react'
import { type Metadata } from 'next'
import OAuthConsent from '@/components/pages/auth/oauth-consent/oauth-consent'

export const metadata: Metadata = {
  title: 'Authorize application',
}

const OAuthConsentPage: React.FC = () => (
  <Suspense>
    <OAuthConsent />
  </Suspense>
)

export default OAuthConsentPage
