'use client'

import React, { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { type UpdateReviewInput } from '@repo/codegen/src/schema'
import { ResponsibilityField } from '@/components/shared/crud-base/form-fields/responsibility-field'
import { type ReviewDetailNode } from '@/lib/graphql-hooks/review'
import { normalizeReviewData, REVIEW_DELEGATE, REVIEW_INTERNAL_OWNER } from '@/components/pages/protected/reviews/review-responsibility'

type TRiskReviewResponsibilityProps = {
  review: ReviewDetailNode
  isEditAllowed: boolean
  onUpdate: (input: UpdateReviewInput) => Promise<boolean>
}

export const RiskReviewResponsibility: React.FC<TRiskReviewResponsibilityProps> = ({ review, isEditAllowed, onUpdate }) => {
  const form = useForm({ values: normalizeReviewData(review) })
  const [internalEditing, setInternalEditing] = useState<string | null>(null)

  const handleUpdate = async (input: UpdateReviewInput) => {
    if (!(await onUpdate(input))) {
      form.reset(normalizeReviewData(review))
    }
  }

  const sharedProps = {
    isEditing: false,
    isEditAllowed,
    internalEditing,
    setInternalEditing,
    handleUpdate,
  }

  return (
    <FormProvider {...form}>
      <div className="grid gap-4 @md:grid-cols-2">
        <ResponsibilityField name="internalOwner" {...REVIEW_INTERNAL_OWNER} label="Owner" tooltipContent="Who owns this review internally" {...sharedProps} />
        <ResponsibilityField name="delegate" {...REVIEW_DELEGATE} label="Delegate" tooltipContent="Who this review is delegated to" {...sharedProps} />
      </div>
    </FormProvider>
  )
}
