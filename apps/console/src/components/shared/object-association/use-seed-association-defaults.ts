import { useEffect } from 'react'
import { useFormContext, useFormState } from 'react-hook-form'
import { isDeepEqual } from '@/utils/input-diff'
import { type TObjectAssociationMap } from './types/TObjectAssociationMap'

export const useSeedAssociationDefaults = (initialData: TObjectAssociationMap<string>, enabled: boolean) => {
  const { control, register, resetField, getFieldState } = useFormContext<Record<string, string[]>>()
  const { defaultValues } = useFormState({ control })

  useEffect(() => {
    if (!enabled) return
    Object.entries(initialData)
      .filter(([key, ids]) => !isDeepEqual(defaultValues?.[key], ids))
      .filter(([key]) => !getFieldState(key).isDirty)
      .forEach(([key, ids]) => {
        register(key)
        resetField(key, { defaultValue: ids })
      })
  }, [initialData, defaultValues, enabled, register, resetField, getFieldState])
}
