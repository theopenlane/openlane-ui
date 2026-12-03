'use client'

import { useMemo } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ControlImplementationDocumentStatus } from '@repo/codegen/src/schema'
import { type Value } from 'platejs'
import { responsibilityFieldSchema } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'

const buildFormSchema = (requireTitle: boolean) =>
  z.object({
    title: z
      .string()
      .optional()
      .refine((value) => !requireTitle || !!value?.trim(), { error: 'Title is required' }),
    details: z.custom<Value | string>().optional(),
    status: z.enum(ControlImplementationDocumentStatus).optional(),
    implementationDate: z.date().nullable().optional(),
    internalOwner: responsibilityFieldSchema,
    delegate: responsibilityFieldSchema,
    controlIDs: z.array(z.string()).optional(),
    subcontrolIDs: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
    verified: z.boolean().optional(),
  })

export type TFormData = z.infer<ReturnType<typeof buildFormSchema>> & { id?: string; revision?: string }

const useFormSchema = ({ isCreate = false }: { isCreate?: boolean } = {}) => {
  const schema = useMemo(() => buildFormSchema(isCreate), [isCreate])

  return {
    form: useForm<TFormData>({
      resolver: zodResolver(schema),
      defaultValues: {
        status: ControlImplementationDocumentStatus.DRAFT,
      },
    }),
  }
}

export default useFormSchema
