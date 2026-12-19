'use client'

import React, { useCallback, useState } from 'react'
import { Button } from '@theopenlane/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'

export type TSyncChoice = 'both' | 'single' | 'cancel'

export type TSyncPrompt = {
  title: string
  description: string
  singleLabel: string
  bothLabel: string
}

type TPendingPrompt = { prompt: TSyncPrompt; resolve: (choice: TSyncChoice) => void }

export const useSyncChoice = () => {
  const [pending, setPending] = useState<TPendingPrompt | null>(null)

  const askSyncChoice = useCallback((prompt: TSyncPrompt) => new Promise<TSyncChoice>((resolve) => setPending({ prompt, resolve })), [])

  const settle = (choice: TSyncChoice) => {
    pending?.resolve(choice)
    setPending(null)
  }

  const syncDialog = pending && (
    <Dialog open onOpenChange={(open) => !open && settle('cancel')}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{pending.prompt.title}</DialogTitle>
          <DialogDescription>{pending.prompt.description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => settle('cancel')}>
            Cancel
          </Button>
          <Button type="button" variant="secondary" onClick={() => settle('single')}>
            {pending.prompt.singleLabel}
          </Button>
          <Button type="button" onClick={() => settle('both')}>
            {pending.prompt.bothLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )

  return { askSyncChoice, syncDialog }
}
