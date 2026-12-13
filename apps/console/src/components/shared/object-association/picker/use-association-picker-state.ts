import { useMemo, useState } from 'react'
import { OBJECT_QUERY_CONFIG, type ObjectTypeObjects } from '@/components/shared/object-association/object-association-config'
import { useModuleAccess } from '@/lib/subscription-plan/hooks/use-module-access'
import { EMPTY_ASSOCIATION_VIEW, type TAssociationView } from './association-results'

export const useSelectableAssociationTypes = (objectTypes: readonly ObjectTypeObjects[]) => {
  const { hasObjectType } = useModuleAccess()
  return useMemo(() => objectTypes.filter((type) => hasObjectType(OBJECT_QUERY_CONFIG[type].objectType)), [objectTypes, hasObjectType])
}

export const useAssociationPickerState = (selectableTypes: readonly ObjectTypeObjects[], defaultType?: ObjectTypeObjects) => {
  const [pickedType, setPickedType] = useState(defaultType)
  const [views, setViews] = useState<Partial<Record<ObjectTypeObjects, TAssociationView>>>({})

  const selectedType = selectableTypes.find((type) => type === pickedType) ?? selectableTypes[0] ?? null
  const view = (selectedType && views[selectedType]) ?? EMPTY_ASSOCIATION_VIEW

  const setView = (next: TAssociationView) => {
    if (selectedType) setViews((previous) => ({ ...previous, [selectedType]: next }))
  }

  return { selectedType, setPickedType, view, setView }
}
