import { useMemo } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { ASSOCIATION_SECTION_CONFIG } from './object-association-config'
import { type TAssociationItem } from './association-items'
import { type TAssociationUpdateInput, type TObjectAssociationMap } from './types/TObjectAssociationMap'
import { getChangedAssociationIds } from './utils'

export const useFormAssociationSelection = (associationKeys: readonly string[]) => {
  const { control, getValues, setValue } = useFormContext<Record<string, string[] | undefined>>()
  const watched = useWatch({ control, name: associationKeys })

  const selection = useMemo<TObjectAssociationMap<string>>(() => Object.fromEntries(associationKeys.map((key, index) => [key, watched[index] ?? []])), [associationKeys, watched])

  const writeIds = (key: string, ids: string[]) => setValue(key, ids, { shouldDirty: true })

  const applyChanges = async (input: TAssociationUpdateInput<string>) => {
    const current = Object.fromEntries(associationKeys.map((key) => [key, getValues(key)]))
    Object.entries(getChangedAssociationIds(current, input, associationKeys)).forEach(([key, ids]) => writeIds(key, ids ?? []))
  }

  const removeItem = (item: TAssociationItem) => {
    const key = ASSOCIATION_SECTION_CONFIG[item.kind].inputName
    if (associationKeys.includes(key))
      writeIds(
        key,
        (getValues(key) ?? []).filter((id) => id !== item.id),
      )
  }

  return { selection, applyChanges, removeItem }
}
