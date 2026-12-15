'use client'

import React, { useId, useState } from 'react'
import { Check, Clock } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { Textarea } from '@theopenlane/ui/textarea'
import { FormMessage } from '@theopenlane/ui/form'
import { Label } from '@theopenlane/ui/label'
import { Callout } from '@/components/shared/callout/callout'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'

type TReviewApprovalBannerProps = {
  onApprove: () => Promise<void>
  onRequestChanges: (message: string) => Promise<boolean>
}

export const ReviewApprovalBanner: React.FC<TReviewApprovalBannerProps> = ({ onApprove, onRequestChanges }) => {
  const [isRequestingChanges, setIsRequestingChanges] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState<'approve' | 'requestChanges' | null>(null)
  const messageId = useId()

  const run = async (kind: 'approve' | 'requestChanges', action: () => Promise<void>) => {
    if (pending) return
    setPending(kind)
    try {
      await action()
    } finally {
      setPending(null)
    }
  }

  const submitRequestChanges = () => {
    if (!message.trim()) {
      setError('Explain what needs to change')
      return
    }
    void run('requestChanges', async () => {
      if (await onRequestChanges(message.trim())) {
        setMessage('')
        setIsRequestingChanges(false)
      }
    })
  }

  if (isRequestingChanges) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <Label htmlFor={messageId}>
          What needs to change?
          <span aria-hidden="true" className="ml-0.5 text-destructive">
            *
          </span>
          <span className="sr-only"> (required)</span>
        </Label>
        <div className="flex flex-col">
          <Textarea
            id={messageId}
            autoFocus
            aria-required
            aria-invalid={!!error}
            aria-describedby={error ? `${messageId}-error` : undefined}
            placeholder="Explain what the reviewer should fix. This is posted as a comment."
            value={message}
            onChange={(event) => {
              setMessage(event.currentTarget.value)
              setError(undefined)
            }}
          />
          <FormMessage id={`${messageId}-error`}>{error}</FormMessage>
        </div>
        <div className="flex justify-end gap-2">
          <CancelButton onClick={() => setIsRequestingChanges(false)} disabled={pending !== null} />
          <Button type="button" onClick={submitRequestChanges} loading={pending === 'requestChanges'} disabled={pending !== null}>
            Request Changes
          </Button>
        </div>
      </div>
    )
  }

  return (
    <Callout
      variant="warning"
      icon={Clock}
      compact
      action={
        <>
          <Button type="button" variant="secondary" onClick={() => setIsRequestingChanges(true)} disabled={pending !== null}>
            Request Changes
          </Button>
          <Button type="button" variant="approve" icon={<Check size={16} />} iconPosition="left" onClick={() => run('approve', onApprove)} loading={pending === 'approve'} disabled={pending !== null}>
            Approve
          </Button>
        </>
      }
    >
      This review is complete and waiting for approval.
    </Callout>
  )
}
