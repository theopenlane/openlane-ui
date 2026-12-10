'use client'

import React from 'react'
import { type ReviewQuery } from '@repo/codegen/src/schema'
import ReviewSectionCard from './review-section-card'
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
    <ReviewSectionCard title="Comments">
      <ReviewCommentList comments={data?.comments} />
    </ReviewSectionCard>
  )
}
