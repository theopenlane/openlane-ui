'use client'

import React from 'react'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { useExclusiveAction } from '@/hooks/useExclusiveAction'
import { useNotification } from '@/hooks/useNotification'
import { UnlinkedBeforeDeleteError, useDeleteTrustCenterControl } from '@/lib/graphql-hooks/trust-center-control'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { type TDeletableRow } from './trust-center-control-card'
import { rowLabel, sourceLabel } from './trust-center-control-rows'

type TDeleteControlDialogProps = {
  row: TDeletableRow
  onClose: () => void
  onDeleted: () => void
}

const DeleteControlDialog: React.FC<TDeleteControlDialogProps> = ({ row, onClose, onDeleted }) => {
  const { mutateAsync: deleteControl } = useDeleteTrustCenterControl()
  const { pending, runExclusive } = useExclusiveAction<'delete'>()
  const { successNotification, errorNotification } = useNotification()

  const handleConfirm = async () => {
    try {
      await deleteControl({ trustCenterControlId: row.trustCenterControlId, mapping: row.mapping })
      successNotification({ title: 'Control deleted' })
      onDeleted()
      onClose()
    } catch (error) {
      const isUnlinked = error instanceof UnlinkedBeforeDeleteError
      const message = parseErrorMessage(isUnlinked ? error.cause : error)
      errorNotification({
        title: 'Could not delete the control',
        description: isUnlinked && row.source ? `It was unlinked from ${sourceLabel(row.source)} but not deleted: ${message}` : message,
      })
      if (isUnlinked) onClose()
    }
  }

  return (
    <ConfirmationDialog
      open
      onOpenChange={(open) => !open && !pending && onClose()}
      onConfirm={() => runExclusive('delete', handleConfirm)}
      loading={!!pending}
      closeOnConfirm={false}
      title="Delete trust center control"
      description={
        <>
          <b>{rowLabel(row)}</b> will be deleted{row.isPublished ? ' and removed from your trust center' : ''}.
          {row.source &&
            (row.source.publicRepresentation
              ? ` ${sourceLabel(row.source)} and its public representation are kept, so you can publish it again from Your controls.`
              : ` ${sourceLabel(row.source)} is not changed.`)}
        </>
      }
      confirmationText="Delete"
      confirmationTextVariant="destructive"
    />
  )
}

export default DeleteControlDialog
