'use client'

import React, { useState } from 'react'
import useFormSchema from './hooks/use-form-schema'
import { REVIEW_UPDATE_FIELDS } from './hooks/review-update-fields'
import { type ReviewDetailNode, useReview, useBulkDeleteReview } from '@/lib/graphql-hooks/review'
import { GenericDetailsSheet } from '@/components/shared/crud-base/generic-sheet'
import { getFieldsToRender } from './table/table-config'
import { type ReviewSheetConfig, type ReviewFieldProps, objectType } from './table/types'
import { reviewFormMenuAction } from './common/review-menu-actions'
import { useReviewEnumOptions } from './hooks/use-review-enum-options'
import { useReviewStatusUpdate } from './hooks/use-review-status-update'
import { type TReviewSubject, useIsReviewSubjectLinked } from './hooks/use-is-review-subject-linked'
import { normalizeReviewData } from './review-responsibility'
import { AccessReviewRedirect } from './common/access-review-redirect'
import { accessReviewDirectoryName } from './common/access-review-target'

export type TReviewOverrideProps = {
  onSeeAllFields: () => void
}

type Props = {
  entityId: string | null
  onClose: () => void
  renderOverride?: (props: TReviewOverrideProps) => React.ReactNode
  subject?: TReviewSubject
}

const ViewReviewSheet: React.FC<Props> = ({ entityId, onClose, renderOverride, subject }) => {
  const { form } = useFormSchema()
  const [isShowingAllFields, setIsShowingAllFields] = useState(false)
  const [hasShownAllFields, setHasShownAllFields] = useState(false)
  const [shownEntityId, setShownEntityId] = useState(entityId)
  if (shownEntityId !== entityId) {
    setShownEntityId(entityId)
    setIsShowingAllFields(false)
    setHasShownAllFields(false)
  }

  const showAllFields = () => {
    setIsShowingAllFields(true)
    setHasShownAllFields(true)
  }

  const isSubjectLinked = useIsReviewSubjectLinked(entityId, subject, hasShownAllFields)
  const override = isSubjectLinked ? renderOverride?.({ onSeeAllFields: showAllFields }) : undefined
  const overrideContent = isShowingAllFields ? undefined : override
  const { data, isLoading } = useReview(entityId || undefined)
  const review = entityId && data?.review?.id === entityId ? data.review : undefined

  const updateMutation = useReviewStatusUpdate(review, !overrideContent)
  const baseBulkDeleteMutation = useBulkDeleteReview()

  const deleteMutation = {
    isPending: baseBulkDeleteMutation.isPending,
    mutateAsync: async (params: { ids: string[] }) => {
      const result = await baseBulkDeleteMutation.mutateAsync({ ids: params.ids })
      return result.deleteBulkReview
    },
  }

  const { enumOpts, enumCreateHandlers } = useReviewEnumOptions()

  const getName = (d: ReviewDetailNode) => {
    return d?.title
  }

  const sheetConfig: ReviewSheetConfig = {
    objectType,
    form,
    entityId,
    isCreateMode: false,
    data: entityId ? data?.review : undefined,
    isFetching: isLoading,
    deleteMutation,
    onClose,
    basePath: '/exposure/reviews',
    normalizeData: normalizeReviewData,
    update: { mutation: updateMutation, fields: REVIEW_UPDATE_FIELDS },
    getName,
    renderFields: (props: ReviewFieldProps) => getFieldsToRender(props, { enumOptions: enumOpts, enumCreateHandlers }),
  }

  if (review && accessReviewDirectoryName(review)) return <AccessReviewRedirect key={review.id} reviewId={review.id} onClose={onClose} />

  return (
    <GenericDetailsSheet
      onClose={onClose}
      {...sheetConfig}
      overrideHeader={overrideContent ? null : undefined}
      overrideContent={overrideContent}
      extraMenuActions={isShowingAllFields && override ? [reviewFormMenuAction(() => setIsShowingAllFields(false))] : undefined}
    />
  )
}

export default ViewReviewSheet
