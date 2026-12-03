'use client'

import { useCallback, useMemo } from 'react'
import { ReviewStatusOptions } from '@/components/shared/enum-mapper/review-enum'
import { REVIEW_CLASSIFICATION_ENUM, REVIEW_KIND_ENUM, useCreatableEnumOptions, useGetCustomTypeEnums } from '@/lib/graphql-hooks/custom-type-enum'
import { useGetTags } from '@/lib/graphql-hooks/tag-definition'
import { type EnumCreateHandlers, type EnumOptions } from '../table/types'

export const useReviewEnumOptions = () => {
  const { enumOptions: environmentOptions } = useGetCustomTypeEnums({ where: { field: 'environment' } })
  const { enumOptions: scopeOptions } = useGetCustomTypeEnums({ where: { field: 'scope' } })
  const { enumOptions: reviewKindOptions, onCreateOption: createReviewKind } = useCreatableEnumOptions(REVIEW_KIND_ENUM)
  const { enumOptions: reviewClassificationOptions, onCreateOption: createReviewClassification } = useCreatableEnumOptions(REVIEW_CLASSIFICATION_ENUM)
  const { tagOptions } = useGetTags()

  const enumOpts = useMemo<EnumOptions>(
    () => ({ environmentOptions, scopeOptions, reviewKindOptions, reviewClassificationOptions, tagOptions, statusOptions: ReviewStatusOptions }),
    [environmentOptions, scopeOptions, reviewKindOptions, reviewClassificationOptions, tagOptions],
  )

  const enumCreateHandlers: EnumCreateHandlers = { reviewKindName: createReviewKind, reviewClassificationName: createReviewClassification }

  return { enumOpts, enumCreateHandlers }
}

type TReviewEnumDescriptor = typeof REVIEW_KIND_ENUM | typeof REVIEW_CLASSIFICATION_ENUM

export const useWritableReviewEnumName = (descriptor: TReviewEnumDescriptor) => {
  const { enumOptions, canCreate } = useCreatableEnumOptions(descriptor)

  return useCallback(
    (name: string | null | undefined) => {
      if (!name) return undefined
      const normalized = name.toLowerCase()
      return canCreate || enumOptions.some((option) => option.value.toLowerCase() === normalized) ? name : undefined
    },
    [canCreate, enumOptions],
  )
}
