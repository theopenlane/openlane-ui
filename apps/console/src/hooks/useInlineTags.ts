'use client'

import { useEffect, useEffectEvent, useMemo, useRef } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import useClickOutsideWithPortal from '@/hooks/useClickOutsideWithPortal'
import useEscapeKey from '@/hooks/useEscapeKey'

type TTagsFormData = { tags?: (string | undefined)[] | null }

export type TInlineTagsArgs = {
  savedTags?: string[] | null
  internalEditing: string | null
  setInternalEditing: (field: string | null) => void
  handleUpdate?: (input: { tags: string[] }, options?: TPersistOptions) => Promise<void> | void
}

export const useInlineTags = ({ savedTags, internalEditing, setInternalEditing, handleUpdate }: TInlineTagsArgs) => {
  const { control, resetField } = useFormContext<TTagsFormData>()
  const persistField = usePersistFormField<TTagsFormData>()
  const tags = useWatch({ control, name: 'tags' })
  const tagValues = useMemo(() => (tags ?? []).filter((tag): tag is string => typeof tag === 'string').map((tag) => ({ value: tag, label: tag })), [tags])
  const triggerRef = useRef<HTMLDivElement>(null)
  const isInlineEditing = internalEditing === 'tags'

  const wasInlineEditingRef = useRef(false)

  const saveTags = () => {
    const current = savedTags ?? []
    const next = tagValues.map(({ value }) => value)
    const isChanged = next.length !== current.length || next.some((tag) => !current.includes(tag))
    if (isChanged && handleUpdate) void persistField('tags', next, (options) => handleUpdate({ tags: next }, options))
  }

  const saveWhenAnotherFieldOpens = useEffectEvent((editingField: string | null) => {
    if (wasInlineEditingRef.current && editingField !== null && editingField !== 'tags') saveTags()
    wasInlineEditingRef.current = editingField === 'tags'
  })

  useEffect(() => {
    saveWhenAnotherFieldOpens(internalEditing)
  }, [internalEditing])

  useClickOutsideWithPortal(
    () => {
      setInternalEditing(null)
      saveTags()
    },
    { refs: { triggerRef }, enabled: isInlineEditing },
  )

  useEscapeKey(
    () => {
      resetField('tags')
      setInternalEditing(null)
    },
    { enabled: isInlineEditing },
  )

  return { control, tagValues, triggerRef, isInlineEditing }
}
