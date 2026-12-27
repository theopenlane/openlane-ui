import React from 'react'
import { type Metadata } from 'next'
import { AccessReviewPage } from '@/components/pages/protected/reviews/access-review/access-review-page'

export const metadata: Metadata = {
  title: 'User Access Review',
}

const Page: React.FC<{ params: Promise<{ id: string }> }> = async ({ params }) => {
  const { id } = await params
  return <AccessReviewPage reviewId={id} />
}

export default Page
