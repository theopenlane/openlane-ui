'use client'

import React from 'react'
import { Check } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import { SaveButton } from '@/components/shared/save-button/save-button'
import { type TReviewApprovalAction } from './review-approval-actions'

type TReviewApprovalFormActionsProps = {
  pendingAction: TReviewApprovalAction | null
  isCreate: boolean
  isCompleted: boolean
  isApproved: boolean
  isDisabled?: boolean
  onCancel?: () => void
  onSubmit: (action: TReviewApprovalAction) => void
}

const ReviewApprovalFormActions: React.FC<TReviewApprovalFormActionsProps> = ({ pendingAction, isCreate, isCompleted, isApproved, isDisabled = false, onCancel, onSubmit }) => {
  const isBusy = pendingAction !== null
  const isSubmitDisabled = isBusy || isDisabled

  return (
    <>
      {onCancel && <CancelButton onClick={onCancel} disabled={isBusy} />}

      {isCreate ? (
        <>
          <SaveButton type="button" variant="secondary" onClick={() => onSubmit('draft')} loading={pendingAction === 'draft'} disabled={isSubmitDisabled} title="Save as Draft" />
          <Button type="button" onClick={() => onSubmit('complete')} loading={pendingAction === 'complete'} disabled={isSubmitDisabled}>
            Complete
          </Button>
          <Button
            type="button"
            variant="approve"
            icon={<Check size={16} />}
            iconPosition="left"
            onClick={() => onSubmit('completeAndApprove')}
            loading={pendingAction === 'completeAndApprove'}
            disabled={isSubmitDisabled}
          >
            Complete and Approve
          </Button>
        </>
      ) : (
        <>
          {!isCompleted && (
            <Button type="button" variant="secondary" onClick={() => onSubmit('complete')} loading={pendingAction === 'complete'} disabled={isSubmitDisabled}>
              Complete
            </Button>
          )}
          <SaveButton type="button" onClick={() => onSubmit('save')} loading={pendingAction === 'save'} disabled={isSubmitDisabled} title="Save Changes" />
          {!isApproved &&
            (isCompleted ? (
              <Button
                type="button"
                variant="approve"
                icon={<Check size={16} />}
                iconPosition="left"
                onClick={() => onSubmit('approve')}
                loading={pendingAction === 'approve'}
                disabled={isSubmitDisabled}
              >
                Approve
              </Button>
            ) : (
              <Button
                type="button"
                variant="approve"
                icon={<Check size={16} />}
                iconPosition="left"
                onClick={() => onSubmit('completeAndApprove')}
                loading={pendingAction === 'completeAndApprove'}
                disabled={isSubmitDisabled}
              >
                Complete and Approve
              </Button>
            ))}
        </>
      )}
    </>
  )
}

export default ReviewApprovalFormActions
