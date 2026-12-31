'use client'

import { useEffect } from 'react'
import { useNotification } from '@/hooks/useNotification'

type SheetLoadFailedProps = {
  onClose: () => void
}

export const SheetLoadFailed = ({ onClose }: SheetLoadFailedProps) => {
  const { errorNotification } = useNotification()

  useEffect(() => {
    errorNotification({
      title: 'Could not open details',
      description: 'Save any changes, then reload the page and try again.',
    })
    onClose()
  }, [errorNotification, onClose])

  return null
}
