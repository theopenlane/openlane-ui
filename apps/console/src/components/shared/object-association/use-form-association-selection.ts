import { useMemo } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { ASSOCIATION_SECTION_CONFIG } from './object-association-config'
import { type TAssociationItem } from './association-items'
import { type TAssociationUpdateInput, type TObjectAssociationMap } from './types/TObjectAssociationMap'
import { buildMutationKey } from './utils'

export const useFormAssociationSelection = (associationKeys: readonly string[]) => {
  const { control, getValues, setValue } = useFormContext<Record<string, string[] | undefined>>()
  const watched = useWatch({ control, name: associationKeys })

  const selection = useMemo<TObjectAssociationMap<string>>(() => Object.fromEntries(associationKeys.map((key, index) => [key, watched[index] ?? []])), [associationKeys, watched])

  const writeIds = (key: string, ids: string[]) => setValue(key, ids, { shouldDirty: true })

  const applyChanges = async (input: TAssociationUpdateInput<string>) => {
    associationKeys.forEach((key) => {
      const added = input[buildMutationKey('add', key)] ?? []
      const removed = new Set(input[buildMutationKey('remove', key)] ?? [])
      if (added.length === 0 && removed.size === 0) return
      writeIds(
        key,
        [...new Set([...(getValues(key) ?? []), ...added])].filter((id) => !removed.has(id)),
      )
    })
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
