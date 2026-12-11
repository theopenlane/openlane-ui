'use client'

import React from 'react'
import AssociateObjectsInline from '@/components/shared/object-association/picker/associate-objects-inline'
import { type TAssociationChanges } from '@/components/shared/object-association/picker/use-association-changes'
import { PROGRAM_ASSOCIATION_TYPES } from '../../shared/program-association-types'

type TAdvancedSetupStep5Props = {
  associations: TAssociationChanges
}

const describeEmpty = (typeLabel: string) => `Create the program now and link ${typeLabel} later. Anything you select under the other tabs is still linked.`

const AdvancedSetupStep5 = ({ associations }: TAdvancedSetupStep5Props) => (
  <div className="space-y-6">
    <div>
      <h2 className="text-lg font-medium">Associate Existing Objects</h2>
      <p className="text-sm text-muted-foreground">Link risks, policies, and procedures you already manage to this program. Select across tabs; nothing is linked until you create the program.</p>
    </div>
    <AssociateObjectsInline objectTypes={PROGRAM_ASSOCIATION_TYPES} changes={associations} emptyDescription={describeEmpty} />
  </div>
)

export default AdvancedSetupStep5
