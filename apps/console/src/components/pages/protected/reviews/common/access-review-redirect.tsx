'use client'

import type React from 'react'
import { useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { accessReviewHref } from './access-review-target'

type TAccessReviewRedirectProps = {
  reviewId: string
  onClose: () => void
}

export const AccessReviewRedirect: React.FC<TAccessReviewRedirectProps> = ({ reviewId, onClose }) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const hasRedirectedRef = useRef(false)
  const isOpenedByUrl = [...searchParams.values()].includes(reviewId)

  useEffect(() => {
    if (hasRedirectedRef.current) return
    hasRedirectedRef.current = true
    if (isOpenedByUrl) {
      router.replace(accessReviewHref(reviewId))
      return
    }
    onClose()
    router.push(accessReviewHref(reviewId))
  }, [reviewId, isOpenedByUrl, onClose, router])

  return null
}
