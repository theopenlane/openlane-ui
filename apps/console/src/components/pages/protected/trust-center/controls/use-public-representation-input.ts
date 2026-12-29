import { useCallback } from 'react'
import { type UpdateControlInput } from '@repo/codegen/src/schema'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import { plainTextToPlateValue } from '@/components/shared/plate/plate-utils'

export const usePublicRepresentationInput = () => {
  const { convertToHtml } = usePlateEditor()

  return useCallback(async (text: string): Promise<UpdateControlInput> => ({ publicRepresentation: await convertToHtml(plainTextToPlateValue(text)) }), [convertToHtml])
}
