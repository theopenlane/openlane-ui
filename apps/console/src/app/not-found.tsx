'use client'

import dynamic from 'next/dynamic'

const NotFoundPage = dynamic(() => import('@/components/shared/error/not-found-page'))

export default function NotFound() {
  return <NotFoundPage />
}
