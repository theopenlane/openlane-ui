'use client'

import React, { useState } from 'react'
import { type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { type UpdateIdentityHolderInput, type IdentityHolderQuery } from '@repo/codegen/src/schema'
import { ResponsibilityField } from '@/components/shared/crud-base/form-fields/responsibility-field'
import { TextField } from '@/components/shared/crud-base/form-fields/text-field'
import { AuditPropertyRows } from '@/components/shared/property-row/audit-property-rows'
import { PropertyCard } from '@/components/shared/property-row/property-card'
import { TagsPropertyRow } from '@/components/shared/property-row/tags-property-row'
import { UserRound, Hash, KeyRound } from 'lucide-react'

const iconClass = 'h-4 w-4'

interface PersonnelPropertiesSidebarProps {
  data: IdentityHolderQuery['identityHolder']
  isEditing: boolean
  handleUpdate: (input: UpdateIdentityHolderInput, options?: TPersistOptions) => Promise<void>
  canEdit: boolean
}

const PersonnelPropertiesSidebar: React.FC<PersonnelPropertiesSidebarProps> = ({ data, isEditing, handleUpdate, canEdit: canEditPersonnel }) => {
  const [internalEditing, setInternalEditing] = useState<string | null>(null)

  const sharedFieldProps = {
    isEditing,
    isEditAllowed: canEditPersonnel,
    isCreate: false,
    data,
    internalEditing,
    setInternalEditing,
    handleUpdate,
    layout: 'property-row' as const,
  }

  return (
    <PropertyCard>
      <TextField name="externalUserID" label="External User ID" icon={<Hash className={iconClass} />} tooltipContent="The user ID in an external system" {...sharedFieldProps} />

      <TextField name="externalReferenceID" label="External Ref ID" icon={<KeyRound className={iconClass} />} tooltipContent="A reference ID from an external system" {...sharedFieldProps} />

      <ResponsibilityField
        name="internalOwner"
        fieldBaseName="internalOwner"
        label="Internal Owner"
        icon={<UserRound className={iconClass} />}
        layout="property-row"
        tooltipContent="The internal owner responsible for this personnel record"
        isEditing={isEditing}
        isEditAllowed={canEditPersonnel}
        isCreate={false}
        internalEditing={internalEditing}
        setInternalEditing={setInternalEditing}
        handleUpdate={(input) => handleUpdate(input as UpdateIdentityHolderInput)}
      />

      <AuditPropertyRows record={data} />

      <TagsPropertyRow savedTags={data.tags} isEditing={isEditing} canEdit={canEditPersonnel} internalEditing={internalEditing} setInternalEditing={setInternalEditing} handleUpdate={handleUpdate} />
    </PropertyCard>
  )
}

export default PersonnelPropertiesSidebar
