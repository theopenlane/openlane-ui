'use client'

import { useMemo } from 'react'
import { useSession } from 'next-auth/react'
import { UNKNOWN_AUTHOR_LABEL } from '@/lib/authors'
import { sessionReviewerUserId } from '../review-responsibility'
import { type ReviewFormData } from './use-form-schema'

export const useReviewCreateDefaults = (): Partial<ReviewFormData> => {
  const { data: session } = useSession()
  const userId = sessionReviewerUserId(session)
  const displayName = session?.user?.name || session?.user?.email || UNKNOWN_AUTHOR_LABEL

  return useMemo(() => (userId ? { reviewedBy: { type: 'user', value: userId, displayName } } : {}), [userId, displayName])
}
