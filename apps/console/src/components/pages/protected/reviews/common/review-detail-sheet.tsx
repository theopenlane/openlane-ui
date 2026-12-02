'use client'

import React from 'react'
import useFormSchema from '@/components/pages/protected/reviews/hooks/use-form-schema'
import { REVIEW_UPDATE_FIELDS } from '@/components/pages/protected/reviews/hooks/review-update-fields'
import { type ReviewDetailNode, useReview, useUpdateReview, useBulkDeleteReview } from '@/lib/graphql-hooks/review'
import { GenericDetailsSheet } from '@/components/shared/crud-base/generic-sheet'
import { getFieldsToRender } from '@/components/pages/protected/reviews/table/table-config'
import { type ReviewSheetConfig, type ReviewFieldProps, objectType } from '@/components/pages/protected/reviews/table/types'
import { type UpdateReviewInput } from '@repo/codegen/src/schema'
import { useReviewEnumOptions } from '@/components/pages/protected/reviews/hooks/use-review-enum-options'
import { normalizeReviewData } from '@/components/pages/protected/reviews/review-responsibility'

interface ReviewDetailSheetProps {
  reviewId: string
  onClose: () => void
}

const ReviewDetailSheet: React.FC<ReviewDetailSheetProps> = ({ reviewId, onClose }) => {
  const { form } = useFormSchema()

  const { data, isFetching } = useReview(reviewId)

  const baseUpdateMutation = useUpdateReview()
  const baseDeleteMutation = useBulkDeleteReview()

  const updateMutation = {
    isPending: baseUpdateMutation.isPending,
    mutateAsync: async (params: { id: string; input: UpdateReviewInput }) => baseUpdateMutation.mutateAsync({ updateReviewId: params.id, input: params.input }),
  }

  const deleteMutation = {
    isPending: baseDeleteMutation.isPending,
    mutateAsync: async (params: { ids: string[] }) => {
      const result = await baseDeleteMutation.mutateAsync({ ids: params.ids })
      return result.deleteBulkReview
    },
  }

  const { enumOpts, enumCreateHandlers } = useReviewEnumOptions()

  const getName = (d: ReviewDetailNode) => d?.title

  const sheetConfig: ReviewSheetConfig = {
    objectType,
    form,
    entityId: reviewId,
    isCreateMode: false,
    data: data?.review ?? undefined,
    isFetching,
    deleteMutation,
    normalizeData: normalizeReviewData,
    update: { mutation: updateMutation, fields: REVIEW_UPDATE_FIELDS },
    getName,
    renderFields: (props: ReviewFieldProps) => getFieldsToRender(props, { enumOptions: enumOpts, enumCreateHandlers }),
  }

  return <GenericDetailsSheet onClose={onClose} {...sheetConfig} />
}

export default ReviewDetailSheet
