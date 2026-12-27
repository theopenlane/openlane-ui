'use client'

import React, { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { StartAccessReviewDialog } from './start-access-review-dialog'

export const StartAccessReviewAction: React.FC<{ vendorId: string }> = ({ vendorId }) => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button type="button" variant="secondary" icon={<ShieldCheck size={16} />} iconPosition="left" onClick={() => setOpen(true)}>
        Start Access Review
      </Button>
      {open && <StartAccessReviewDialog vendorId={vendorId} onClose={() => setOpen(false)} />}
    </>
  )
}
