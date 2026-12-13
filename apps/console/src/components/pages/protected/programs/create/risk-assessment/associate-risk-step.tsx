'use client'

import React from 'react'
import AssociateObjectsInline from '@/components/shared/object-association/picker/associate-objects-inline'
import { type TAssociationChanges } from '@/components/shared/object-association/picker/use-association-changes'
import { RISK_PROGRAM_ASSOCIATION_TYPES } from '../shared/program-association-types'

type TAssociateRisksStepProps = {
  associations: TAssociationChanges
}

const describeEmpty = (typeLabel: string) => `Create the program now and link ${typeLabel} later.`

const AssociateRisksStep = ({ associations }: TAssociateRisksStepProps) => (
  <div className="space-y-6">
    <div>
      <h2 className="text-lg font-medium">Associate Existing Risks</h2>
      <p className="text-sm text-muted-foreground">Pull in risks your organization has already logged to kickstart this assessment. You can always add more later.</p>
    </div>
    <AssociateObjectsInline objectTypes={RISK_PROGRAM_ASSOCIATION_TYPES} changes={associations} emptyDescription={describeEmpty} />
  </div>
)

export default AssociateRisksStep
