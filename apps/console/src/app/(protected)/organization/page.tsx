import React from 'react'
import { ExistingOrganizations } from '@/components/shared/organization/existing-organizations/existing-organizations'
import { JoinableOrganizations } from '@/components/shared/organization/joinable-organizations/joinable-organizations'
import { CreateOrganizationForm } from '@/components/shared/organization/create-organization/create-organization'
import { type Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Organizations',
}
const OrganizationLanding: React.FC = () => {
  return (
    <section>
      <ExistingOrganizations />
      <JoinableOrganizations />
      <CreateOrganizationForm />
    </section>
  )
}

export default OrganizationLanding
