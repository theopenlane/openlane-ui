import React, { useState } from 'react'
import CancelDialog from '@/components/shared/cancel-dialog/cancel-dialog'

export const useDiscardGuard = (onClose: () => void) => {
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [isDiscardOpen, setIsDiscardOpen] = useState(false)

  const close = () => {
    setIsDiscardOpen(false)
    setHasUnsavedChanges(false)
    onClose()
  }

  const requestClose = () => (hasUnsavedChanges ? setIsDiscardOpen(true) : close())

  const discardDialog = <CancelDialog isOpen={isDiscardOpen} onConfirm={close} onCancel={() => setIsDiscardOpen(false)} />

  return { requestClose, close, setHasUnsavedChanges, discardDialog }
}
