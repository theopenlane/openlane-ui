import React from 'react'
import OnboardingGate from '@/components/pages/protected/onboarding/onboarding-gate'
import OnboardingPage from '@/components/pages/protected/onboarding/onboarding-page'
import { type Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Onboarding',
}
const Page: React.FC = () => {
  return (
    <OnboardingGate>
      <OnboardingPage />
    </OnboardingGate>
  )
}

export default Page
