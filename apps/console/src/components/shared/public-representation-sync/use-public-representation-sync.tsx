'use client'

import { useRef, useState } from 'react'
import { ControlTrustCenterControlVisibility, type UpdateControlInput } from '@repo/codegen/src/schema'
import { useUpdateControl } from '@/lib/graphql-hooks/control'
import { useLinkedTrustCenterControlFetcher, type TLinkedTrustCenterControl } from '@/lib/graphql-hooks/trust-center-control'
import { useNotification } from '@/hooks/useNotification'
import { htmlToText } from '@/lib/html/html-to-text'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { type TSyncPrompt, useSyncChoice } from './use-sync-choice'

type TSaveWithSyncArgs = {
  controlId: string
  input: UpdateControlInput
  save: () => Promise<void>
}

type TSyncPlan = { trustCenterControlId: string; prompt: TSyncPrompt; input: UpdateControlInput }

const buildSyncPlan = (linked: TLinkedTrustCenterControl, text: string): TSyncPlan | null => {
  const isPublished = linked.trustCenterVisibility === ControlTrustCenterControlVisibility.PUBLICLY_VISIBLE
  const name = linked.title || linked.refCode

  if (!text) {
    if (!isPublished) return null
    return {
      trustCenterControlId: linked.id,
      prompt: {
        title: 'Remove it from the trust center too?',
        description: `The trust center control "${name}" is still published with the text you removed.`,
        singleLabel: 'Keep it published',
        bothLabel: 'Remove from trust center',
      },
      input: { trustCenterVisibility: ControlTrustCenterControlVisibility.NOT_VISIBLE },
    }
  }

  if (htmlToText(linked.description ?? '') === text) return null

  return {
    trustCenterControlId: linked.id,
    prompt: {
      title: 'Update the trust center control too?',
      description: `The trust center control "${name}" is linked to this public representation.${isPublished ? ' It is published, so visitors see the new text right away.' : ''}`,
      singleLabel: 'Only this control',
      bothLabel: 'Update both',
    },
    input: { description: text },
  }
}

export const usePublicRepresentationSync = () => {
  const fetchLinkedControl = useLinkedTrustCenterControlFetcher()
  const { mutateAsync: updateControl } = useUpdateControl()
  const { warningNotification } = useNotification()
  const { askSyncChoice, syncDialog } = useSyncChoice()
  const inFlightRef = useRef(false)
  const [isSavingWithSync, setIsSavingWithSync] = useState(false)

  const findSyncPlan = async (controlId: string, { publicRepresentation, clearPublicRepresentation }: UpdateControlInput): Promise<TSyncPlan | null> => {
    if (!publicRepresentation && !clearPublicRepresentation) return null
    try {
      const linked = await fetchLinkedControl(controlId)
      return linked && buildSyncPlan(linked, htmlToText(publicRepresentation ?? ''))
    } catch (error) {
      warningNotification({ title: 'Could not check the linked trust center control', description: parseErrorMessage(error) })
      return null
    }
  }

  const runSave = async ({ controlId, input, save }: TSaveWithSyncArgs): Promise<boolean> => {
    const plan = await findSyncPlan(controlId, input)
    const choice = plan ? await askSyncChoice(plan.prompt) : 'single'
    if (choice === 'cancel') return false

    await save()

    if (plan && choice === 'both') {
      try {
        await updateControl({ updateControlId: plan.trustCenterControlId, input: plan.input })
      } catch (error) {
        warningNotification({ title: 'The trust center control was not updated', description: parseErrorMessage(error) })
      }
    }
    return true
  }

  const saveWithSync = async (args: TSaveWithSyncArgs): Promise<boolean> => {
    if (inFlightRef.current) return false
    inFlightRef.current = true
    setIsSavingWithSync(true)
    try {
      return await runSave(args)
    } finally {
      inFlightRef.current = false
      setIsSavingWithSync(false)
    }
  }

  return { saveWithSync, isSavingWithSync, syncDialog }
}
