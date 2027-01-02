import React from 'react'
import { removeAssociationItem } from '@/components/shared/object-association/association-items'
import AssociationSelectionCard from '@/components/shared/object-association/association-selection-card'
import { ObjectTypeObjects } from '@/components/shared/object-association/object-association-config'
import { type TAssociationUpdateInput, type TObjectAssociationMap } from '@/components/shared/object-association/types/TObjectAssociationMap'
import { getChangedAssociationIds } from '@/components/shared/object-association/utils'
import { TASK_ASSOCIATION_KEYS, TASK_OBJECT_TYPES } from '../../utils'

type TLinkedObjectsProps = {
  selection: TObjectAssociationMap
  onSelectionChange: (selection: TObjectAssociationMap) => void
  defaultSelectedObject?: ObjectTypeObjects
  description: string
  sourceName: string
  successMessage: string
  isSeeding?: boolean
  isSeedError?: boolean
}

const LinkedObjects: React.FC<TLinkedObjectsProps> = ({ selection, onSelectionChange, ...cardProps }) => {
  const applyChanges = async (input: TAssociationUpdateInput<string>) => onSelectionChange({ ...selection, ...getChangedAssociationIds(selection, input, TASK_ASSOCIATION_KEYS) })

  return (
    <AssociationSelectionCard
      {...cardProps}
      title="Linked Objects"
      selection={selection}
      onApply={applyChanges}
      onRemove={(item) => onSelectionChange(removeAssociationItem(selection, item))}
      sourceType={ObjectTypeObjects.TASK}
      allowedObjectTypes={TASK_OBJECT_TYPES}
    />
  )
}

export default LinkedObjects
