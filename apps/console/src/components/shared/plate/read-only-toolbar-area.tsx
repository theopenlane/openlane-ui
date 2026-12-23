'use client'

import React, { useState } from 'react'
import { ReadOnlyToolbarPortalContext } from '@theopenlane/ui/components/editor/read-only-toolbar-portal.ts'

type TReadOnlyToolbarAreaProps = {
  children: React.ReactNode
}

export const ReadOnlyToolbarArea = ({ children }: TReadOnlyToolbarAreaProps) => {
  const [toolbarSlot, setToolbarSlot] = useState<HTMLDivElement | null>(null)

  return (
    <>
      <div ref={setToolbarSlot} className="mb-3 flex justify-end empty:hidden" />
      <ReadOnlyToolbarPortalContext value={toolbarSlot}>{children}</ReadOnlyToolbarPortalContext>
    </>
  )
}
