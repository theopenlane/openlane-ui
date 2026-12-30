import React from 'react'
import { type Metadata } from 'next'
import AccessEventsPage from '@/components/pages/protected/trust-center/access-events/access-events-page'

export const metadata: Metadata = {
  title: 'Access events | Trust Center',
}

const Page: React.FC = () => {
  return <AccessEventsPage />
}

export default Page
