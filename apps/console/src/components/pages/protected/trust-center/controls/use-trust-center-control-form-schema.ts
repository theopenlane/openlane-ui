import { useMemo } from 'react'
import { type DefaultValues, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const buildFormSchema = (isCreate: boolean, isDescriptionRequired: boolean) =>
  z.object({
    title: z
      .string()
      .optional()
      .refine((value) => !isCreate || !!value?.trim(), { error: 'Title is required' }),
    description: z
      .string()
      .trim()
      .refine((value) => !isDescriptionRequired || !!value, { error: 'Description is required' }),
    category: z
      .string()
      .optional()
      .refine((value) => !isCreate || !!value, { error: 'Domain is required' }),
  })

export type TTrustCenterControlFormData = z.infer<ReturnType<typeof buildFormSchema>>

type TUseFormSchemaArgs = { isCreate?: boolean; isDescriptionRequired?: boolean; defaultValues: DefaultValues<TTrustCenterControlFormData> }

const useTrustCenterControlFormSchema = ({ isCreate = false, isDescriptionRequired = true, defaultValues }: TUseFormSchemaArgs) => {
  const schema = useMemo(() => buildFormSchema(isCreate, isDescriptionRequired), [isCreate, isDescriptionRequired])

  return { form: useForm<TTrustCenterControlFormData>({ resolver: zodResolver(schema), defaultValues }) }
}

export default useTrustCenterControlFormSchema
