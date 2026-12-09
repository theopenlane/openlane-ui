import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

const followUpFormSchema = z.object({
  title: z.string().trim().min(1, { message: 'Task title is required' }),
  details: z.string().optional(),
  assigneeID: z.string().optional(),
  due: z.date().nullable().optional(),
})

export type FollowUpFormData = z.infer<typeof followUpFormSchema>

const useFollowUpFormSchema = () => ({
  form: useForm<FollowUpFormData>({ resolver: zodResolver(followUpFormSchema), defaultValues: { title: '', details: '', assigneeID: undefined, due: null } }),
})

export default useFollowUpFormSchema
