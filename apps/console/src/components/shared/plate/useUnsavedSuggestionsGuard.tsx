'use client'

import React, { useState } from 'react'
import { useNavigationGuard } from 'nextjs-nav-guard'
import CancelDialog from '@/components/shared/cancel-dialog/cancel-dialog'

export const useUnsavedSuggestionsGuard = () => {
  const [hasUnsavedSuggestions, setHasUnsavedSuggestions] = useState(false)
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)
  const navGuard = useNavigationGuard({ enabled: hasUnsavedSuggestions })

  const runUnlessUnsaved = (action: () => void) => {
    if (hasUnsavedSuggestions) {
      setPendingAction(() => action)
      return
    }
    action()
  }

  const confirm = () => {
    if (navGuard.active) {
      navGuard.accept()
      return
    }
    pendingAction?.()
    setPendingAction(null)
  }

  const cancel = () => {
    if (navGuard.active) {
      navGuard.reject()
      return
    }
    setPendingAction(null)
  }

  const leaveDialog = <CancelDialog isOpen={navGuard.active || pendingAction !== null} onConfirm={confirm} onCancel={cancel} />

  return { onUnsavedSuggestionsChange: setHasUnsavedSuggestions, runUnlessUnsaved, leaveDialog }
}
