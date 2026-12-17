import React from 'react'
import { type Metadata } from 'next'
import { PageHeading } from '@theopenlane/ui/page-heading'
import { StartAccessReviewButton } from '@/components/pages/protected/reviews/access-review/start-access-review-button'
import ReviewPage from '@/components/pages/protected/reviews/table/page'

export const metadata: Metadata = {
  title: 'Reviews',
}

const Page: React.FC = () => {
  return (
    <>
      <PageHeading heading="Reviews" actions={<StartAccessReviewButton />} />
      <ReviewPage />
    </>
  )
}

export default Page
