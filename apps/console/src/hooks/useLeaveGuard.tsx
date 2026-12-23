'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useNavigationGuard } from 'nextjs-nav-guard'
import CancelDialog, { type TCancelDialogCopy } from '@/components/shared/cancel-dialog/cancel-dialog'

export const useLeaveGuard = (hasUnsavedWork: boolean, copy?: TCancelDialogCopy) => {
  const router = useRouter()
  const [completedHref, setCompletedHref] = useState<string | null>(null)
  const navGuard = useNavigationGuard({ enabled: hasUnsavedWork && !completedHref })

  useEffect(() => {
    if (!completedHref) return
    const timer = setTimeout(() => router.push(completedHref), 0)
    return () => clearTimeout(timer)
  }, [completedHref, router])

  const navigateAfterSave = (href: string) => setCompletedHref(href)

  const leaveDialog = <CancelDialog isOpen={navGuard.active} onConfirm={navGuard.accept} onCancel={navGuard.reject} {...copy} />

  return { navigateAfterSave, leaveDialog }
}
