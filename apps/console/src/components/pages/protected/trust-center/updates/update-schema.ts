import * as z from 'zod'
import { NoteTrustCenterUpdateType } from '@repo/codegen/src/schema'

const buildFormSchema = (requireTitle: boolean) => {
  const title = z.string().max(280)
  return z
    .object({
      title: requireTitle ? title.min(1, 'Title is required') : title,
      text: z.string().min(1, 'Update text is required').max(280),
      notifySubscribers: z.boolean().optional(),
      updateType: z.enum(NoteTrustCenterUpdateType),
      isPublic: z.boolean(),
      displayDate: z.string(),
    })
    .refine((values) => values.updateType !== NoteTrustCenterUpdateType.COMPLIANCE_PROGRESS || values.displayDate !== '', { error: 'Date accomplished is required', path: ['displayDate'] })
}

export const createFormSchema = buildFormSchema(true)
export const editFormSchema = buildFormSchema(false)

export type UpdateFormValues = z.infer<ReturnType<typeof buildFormSchema>>

export const DEFAULT_UPDATE_META = { updateType: NoteTrustCenterUpdateType.GENERAL, isPublic: true, displayDate: '' }
