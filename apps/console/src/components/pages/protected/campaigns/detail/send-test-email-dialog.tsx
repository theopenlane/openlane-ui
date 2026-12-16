'use client'

import React from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'
import { SendTestEmailForm } from './send-test-email-form'

interface SendTestEmailDialogProps {
  campaignId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export const SendTestEmailDialog: React.FC<SendTestEmailDialogProps> = ({ campaignId, open, onOpenChange }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="flex max-w-md flex-col">
      <DialogHeader>
        <DialogTitle>Send Test Email</DialogTitle>
        <p className="text-sm text-muted-foreground">Send a test email to preview how this campaign will look and make sure everything is ready.</p>
      </DialogHeader>
      <SendTestEmailForm campaignId={campaignId} onClose={() => onOpenChange(false)} />
    </DialogContent>
  </Dialog>
)
