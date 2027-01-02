'use client'

import React from 'react'
import { type ReviewQuery } from '@repo/codegen/src/schema'
import SectionCard from '@/components/shared/section-card/section-card'
import ReviewCommentList, { hasReviewComments } from '@/components/pages/protected/reviews/common/review-comment-list'

type ReviewCommentsSectionProps = {
  data?: ReviewQuery['review']
  isCreate?: boolean
}

export const ReviewCommentsSection: React.FC<ReviewCommentsSectionProps> = ({ data, isCreate }) => {
  if (isCreate || !hasReviewComments(data?.comments)) {
    return null
  }

  return (
    <SectionCard title="Comments">
      <ReviewCommentList comments={data?.comments} />
    </SectionCard>
  )
}
