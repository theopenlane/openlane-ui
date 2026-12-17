'use client'

import React, { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { useHasObjectType } from '@/lib/subscription-plan/hooks/use-module-access'
import { StartAccessReviewDialog } from './start-access-review-dialog'

export const StartAccessReviewButton: React.FC = () => {
  const [open, setOpen] = useState(false)
  const { data: permission } = useOrganizationRoles()
  const hasReviews = useHasObjectType(ObjectTypes.REVIEW)

  if (!hasReviews || !permission?.roles?.includes(AccessEnum.CanCreateReview)) return null

  return (
    <>
      <Button type="button" variant="secondary" icon={<ShieldCheck size={16} />} iconPosition="left" onClick={() => setOpen(true)}>
        Start Access Review
      </Button>
      {open && <StartAccessReviewDialog onClose={() => setOpen(false)} />}
    </>
  )
}
