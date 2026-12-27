'use client'

import React, { use, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { ReviewReviewStatus } from '@repo/codegen/src/schema'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { useReview } from '@/lib/graphql-hooks/review'
import { canEdit } from '@/lib/authz/utils'
import { useObjectPermission } from '@/components/shared/crud-base/use-object-permission'
import { Link } from '@/components/shared/link/link'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { breadcrumbs } from '@/components/pages/protected/reviews/table/table-config'
import { accessReviewDirectoryName } from '@/components/pages/protected/reviews/common/access-review-target'
import { AccessReviewEditor } from './access-review-editor'
import { CompletedAccessReview } from './completed-access-review'

type TAccessReviewPageProps = {
  reviewId: string
}

export const AccessReviewPage: React.FC<TAccessReviewPageProps> = ({ reviewId }) => {
  const { setCrumbs } = use(BreadcrumbContext)
  const router = useRouter()
  const { data: session } = useSession()
  const { data, isError } = useReview(reviewId)
  const review = data?.review?.id === reviewId ? data.review : undefined
  const { roles, isLoading: isLoadingRoles } = useObjectPermission(ObjectTypes.REVIEW, reviewId)
  const isLoading = !isError && (!review || isLoadingRoles)
  const title = review?.title
  const directoryName = accessReviewDirectoryName(review)
  const standardReviewId = review && !directoryName ? review.id : null

  useEffect(() => {
    setCrumbs([...breadcrumbs, { label: title, isLoading }])
  }, [setCrumbs, title, isLoading])

  useEffect(() => {
    if (standardReviewId) router.replace(`/exposure/reviews?id=${encodeURIComponent(standardReviewId)}`)
  }, [router, standardReviewId])

  if (isLoading || standardReviewId) {
    return (
      <div className="flex flex-col gap-6" role="status" aria-label="Loading access review">
        <Skeleton height={36} className="w-full max-w-md" />
        <Skeleton height={72} className="w-full" />
        <Skeleton height={320} className="w-full" />
      </div>
    )
  }

  if (!review || !directoryName) {
    return (
      <div className="flex flex-col items-center gap-2 py-16 text-center">
        <p>Access review not found.</p>
        <Link href="/exposure/reviews">Back to reviews</Link>
      </div>
    )
  }

  const props = { review, directoryName, canEditReview: canEdit(roles, session) }

  return review.status === ReviewReviewStatus.COMPLETED ? <CompletedAccessReview key={review.id} {...props} /> : <AccessReviewEditor key={review.id} {...props} />
}
