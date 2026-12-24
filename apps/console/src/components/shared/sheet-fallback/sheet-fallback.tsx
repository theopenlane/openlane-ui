'use client'

import { useEffect } from 'react'
import { Sheet, SheetContent, SheetTitle } from '@theopenlane/ui/sheet'
import { GenericDetailsSheetSkeleton } from '@/components/shared/crud-base/skeleton/details-sheet-skeleton'
import { useNotification } from '@/hooks/useNotification'

type SheetFallbackProps = {
  onClose: () => void
}

export const SheetLoading = ({ onClose }: SheetFallbackProps) => (
  <Sheet open onOpenChange={onClose}>
    <SheetContent minWidth="40vw" initialWidth="60vw" aria-describedby={undefined}>
      <SheetTitle className="sr-only">Loading details</SheetTitle>
      <GenericDetailsSheetSkeleton />
    </SheetContent>
  </Sheet>
)

export const SheetLoadFailed = ({ onClose }: SheetFallbackProps) => {
  const { errorNotification } = useNotification()

  useEffect(() => {
    errorNotification({
      title: 'Could not open details',
      description: 'Save any changes, then reload the page and try again.',
    })
    onClose()
  }, [errorNotification, onClose])

  return null
}
