'use client'
import React from 'react'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'

export type TCancelDialogCopy = {
  title?: string
  description?: string
  confirmationText?: string
}

type TCancelDialogProps = TCancelDialogCopy & {
  onConfirm: () => void
  onCancel: () => void
  isOpen: boolean
}

const CancelDialog: React.FC<TCancelDialogProps> = ({ onConfirm, onCancel, isOpen, title, description = 'You have unsaved changes. Do you want to discard them?', confirmationText = 'Confirm' }) => {
  return (
    <ConfirmationDialog
      open={isOpen}
      onOpenChange={(open) => !open && onCancel()}
      onConfirm={onConfirm}
      title={title}
      confirmationText={confirmationText}
      confirmationTextVariant="destructiveOutline"
      description={description}
    />
  )
}

export default CancelDialog
