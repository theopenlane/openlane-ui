'use client'

import { useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { UNKNOWN_AUTHOR_LABEL } from '@/lib/authors'
import { REVIEW_ASSOCIATION_CONFIG } from '@/components/shared/object-association/association-configs'
import { sessionReviewerUserId } from '../review-responsibility'
import { type ReviewFormData } from './use-form-schema'

type TReviewAssociationKey = (typeof REVIEW_ASSOCIATION_CONFIG.associationKeys)[number]

type TReviewAssociationSeeds = Partial<Record<TReviewAssociationKey, string>>

const NO_SEEDS: TReviewAssociationSeeds = {}

const seededAssociations = (seeds: TReviewAssociationSeeds) =>
  REVIEW_ASSOCIATION_CONFIG.associationKeys.reduce<Partial<Pick<ReviewFormData, TReviewAssociationKey>>>((acc, key) => {
    const id = seeds[key]
    return id ? { ...acc, [key]: [id] } : acc
  }, {})

export const useReviewCreateDefaults = (seeds: TReviewAssociationSeeds = NO_SEEDS): (() => Partial<ReviewFormData>) => {
  const { data: session } = useSession()
  const userId = sessionReviewerUserId(session)
  const displayName = session?.user?.name || session?.user?.email || UNKNOWN_AUTHOR_LABEL

  return useCallback(
    () => ({
      reviewedAt: new Date(),
      ...(userId ? { reviewedBy: { type: 'user' as const, value: userId, displayName } } : {}),
      ...seededAssociations(seeds),
    }),
    [userId, displayName, seeds],
  )
}
