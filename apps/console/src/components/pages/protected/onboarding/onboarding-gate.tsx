'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Logo } from '@theopenlane/ui/logo'
import { LoadingSpinner } from '@/components/shared/loading/loading-spinner'
import OnboardingJoinCard from '@/components/pages/protected/onboarding/onboarding-join-card'
import OnboardingOpenOrganizationCard from '@/components/pages/protected/onboarding/onboarding-open-organization-card'
import { useEnterOrganization } from '@/hooks/useEnterOrganization'
import { usePageRestored } from '@/hooks/usePageRestored'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { useGetOrganizationsForCurrentUser } from '@/lib/graphql-hooks/organization'
import { hasJoinableOrganizations, useJoinableOrganizations } from '@/lib/query-hooks/join-requests'

type OnboardingEntryProps = {
  onSetUpOrganization: () => void
}

const OnboardingEntry = ({ onSetUpOrganization }: OnboardingEntryProps) => {
  const { push } = useRouter()
  const enterOrganization = useEnterOrganization()
  const [isOpening, setIsOpening] = useState(false)
  const [hasShownCard, setHasShownCard] = useState(false)
  const { data: organizationsData, isLoadingOrganizations, isFetching: isFetchingOrganizations } = useGetOrganizationsForCurrentUser({ refetchOnWindowFocus: 'always' })
  const { data: joinable, isLoadingJoinable, isFetching: isFetchingJoinable } = useJoinableOrganizations({ refetchOnWindowFocus: 'always' })

  const organizations = getNodes(organizationsData?.organizations).filter((organization) => !organization.personalOrg)

  const isLoading = isLoadingOrganizations || isLoadingJoinable
  const isFetching = isFetchingOrganizations || isFetchingJoinable
  const hasNothingToJoin = !isLoading && organizations.length === 0 && !hasJoinableOrganizations(joinable)

  const shouldSkipToWizard = hasNothingToJoin && !isFetching && !hasShownCard && !isOpening

  usePageRestored(() => setIsOpening(false))

  useEffect(() => {
    if (shouldSkipToWizard) onSetUpOrganization()
  }, [shouldSkipToWizard, onSetUpOrganization])

  if (!isLoading && !hasNothingToJoin && !hasShownCard) {
    setHasShownCard(true)
  }

  if (isLoading || isOpening || shouldSkipToWizard || (hasNothingToJoin && isFetching)) {
    return <LoadingSpinner label="Loading onboarding" />
  }

  const openOrganization = async (organizationId: string) => {
    setIsOpening(true)

    const outcome = await enterOrganization(organizationId, '/dashboard')

    if (outcome === 'switched') {
      push('/dashboard')
      return
    }

    setIsOpening(outcome === 'redirected')
  }

  return (
    <div className="m-auto flex w-full max-w-2xl flex-col items-center gap-6 px-4 py-8">
      <Logo width={150} height={24} />
      {organizations.length > 0 ? (
        <OnboardingOpenOrganizationCard organizations={organizations} onOpen={openOrganization} onSetUpOrganization={onSetUpOrganization} />
      ) : (
        <OnboardingJoinCard joinable={joinable} onSetUpOrganization={onSetUpOrganization} />
      )}
    </div>
  )
}

type OnboardingGateProps = {
  children: React.ReactNode
}

const OnboardingGate = ({ children }: OnboardingGateProps) => {
  const { data: session } = useSession()
  const [step, setStep] = useState<'entry' | 'wizard' | null>(null)
  const showWizard = useCallback(() => setStep('wizard'), [])

  if (step === null && session) {
    setStep(session.user.isOnboarding ? 'entry' : 'wizard')
  }

  if (step === 'wizard') return children
  if (step === 'entry') return <OnboardingEntry onSetUpOrganization={showWizard} />
  return <LoadingSpinner label="Loading onboarding" />
}

export default OnboardingGate
