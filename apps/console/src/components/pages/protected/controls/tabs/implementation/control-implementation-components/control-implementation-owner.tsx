'use client'

import React from 'react'
import { type ControlImplementationOwnerFieldsFragment } from '@repo/codegen/src/schema'
import { ResponsibilityCell } from '@/components/shared/crud-base/columns/responsibility-cell'

type Props = {
  implementation: ControlImplementationOwnerFieldsFragment
}

export const ControlImplementationOwner: React.FC<Props> = ({ implementation }) => (
  <dl className="flex min-w-0 items-center gap-2 text-sm">
    <dt className="shrink-0 uppercase tracking-widest text-muted-foreground">Owner</dt>
    <dd className="min-w-0">
      <ResponsibilityCell
        user={implementation.internalOwnerUser}
        group={implementation.internalOwnerGroup}
        personnel={implementation.internalOwnerIdentityHolder}
        stringValue={implementation.internalOwner}
      />
    </dd>
  </dl>
)
