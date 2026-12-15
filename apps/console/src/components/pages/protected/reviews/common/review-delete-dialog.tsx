'use client'

import React from 'react'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { useBulkDeleteReview } from '@/lib/graphql-hooks/review'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'

type TReviewDeleteDialogProps = {
  review: { id: string; title?: string | null } | null | undefined
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted: () => void
}

export const ReviewDeleteDialog: React.FC<TReviewDeleteDialogProps> = ({ review, open, onOpenChange, onDeleted }) => {
  const { successNotification, errorNotification } = useNotification()
  const { mutateAsync: deleteReviews, isPending } = useBulkDeleteReview()

  const handleDelete = async () => {
    if (!review || isPending) return
    try {
      const { notDeletedIDs, error } = (await deleteReviews({ ids: [review.id] })).deleteBulkReview
      if (error || (notDeletedIDs?.length ?? 0) > 0) {
        throw new Error(error || 'The review could not be deleted.')
      }
      successNotification({ title: 'Review deleted' })
      onOpenChange(false)
      onDeleted()
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    }
  }

  return (
    <ConfirmationDialog
      open={open}
      onOpenChange={onOpenChange}
      onConfirm={handleDelete}
      confirmationText="Delete"
      loading={isPending}
      title="Delete Review"
      description={
        <>
          This action cannot be undone. This will permanently remove <b>{review?.title}</b>.
        </>
      }
    />
  )
}
