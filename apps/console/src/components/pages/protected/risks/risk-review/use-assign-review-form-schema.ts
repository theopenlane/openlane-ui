import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { responsibilityFieldSchema } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'

const assignReviewFormSchema = z.object({
  title: z.string().trim().min(1, { message: 'Title is required' }),
  internalOwner: responsibilityFieldSchema,
  delegate: responsibilityFieldSchema,
  note: z.string().optional(),
})

export type AssignReviewFormData = z.infer<typeof assignReviewFormSchema>

const useAssignReviewFormSchema = (defaultValues: AssignReviewFormData) => ({
  form: useForm<AssignReviewFormData>({ resolver: zodResolver(assignReviewFormSchema), defaultValues }),
})

export default useAssignReviewFormSchema
