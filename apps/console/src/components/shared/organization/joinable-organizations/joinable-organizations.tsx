'use client'

import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { hasJoinableOrganizations, useJoinableOrganizations } from '@/lib/query-hooks/join-requests'
import { ExistingOrganizationsSkeleton } from '../existing-organizations/existing-organizations-skeleton'
import { JoinableOrganizationsPanel } from './joinable-organizations-panel'

export const JoinableOrganizations = () => {
  const { data, isLoadingJoinable, error } = useJoinableOrganizations()

  useQueryErrorNotification({ error, description: 'Failed to load organizations you can ask to join' })

  if (isLoadingJoinable) {
    return <ExistingOrganizationsSkeleton />
  }

  if (!hasJoinableOrganizations(data)) {
    return null
  }

  return <JoinableOrganizationsPanel joinable={data} returnPath="/organization" />
}
