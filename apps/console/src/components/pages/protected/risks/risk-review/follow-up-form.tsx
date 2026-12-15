'use client'

import React, { useMemo, useState } from 'react'
import { useSession } from 'next-auth/react'
import { Button } from '@theopenlane/ui/button'
import { Input } from '@theopenlane/ui/input'
import { Textarea } from '@theopenlane/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { CalendarPopover } from '@theopenlane/ui/calendar-popover'
import { Form, FormControl, FormField, FormItem, FormMessage } from '@theopenlane/ui/form'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import { UNASSIGNED } from '@/components/pages/protected/tasks/hooks/use-editable-field-form-schema'
import { useUserSelect } from '@/lib/graphql-hooks/member'
import { sessionReviewerUserId } from '@/components/pages/protected/reviews/review-responsibility'
import useFollowUpFormSchema, { type FollowUpFormData } from './use-follow-up-form-schema'
import { type TFollowUpDraft } from './risk-review-follow-ups-panel'

type TFollowUpFormProps = {
  onCancel: () => void
  onAdd: (draft: TFollowUpDraft) => Promise<boolean>
}

export const FollowUpForm: React.FC<TFollowUpFormProps> = ({ onCancel, onAdd }) => {
  const { form } = useFollowUpFormSchema()
  const [isSaving, setIsSaving] = useState(false)
  const { userOptions } = useUserSelect({})
  const { data: session } = useSession()
  const currentUserId = sessionReviewerUserId(session)
  const assigneeOptions = useMemo(
    () => (currentUserId && !userOptions.some((option) => option.value === currentUserId) ? [{ value: currentUserId, label: session?.user?.name || 'Me' }, ...userOptions] : userOptions),
    [currentUserId, session?.user?.name, userOptions],
  )

  const add = async ({ title, details, assigneeID, due }: FollowUpFormData) => {
    if (isSaving) return
    setIsSaving(true)
    const assigneeName = assigneeOptions.find((option) => option.value === assigneeID)?.label
    const didAdd = await onAdd({ title, details: details?.trim() || undefined, assigneeID, assigneeName, due: due ?? undefined })
    setIsSaving(false)
    if (didAdd) {
      form.reset()
    }
  }

  return (
    <Form {...form}>
      <div className="flex flex-col gap-3 rounded-md border border-border p-3">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <Input {...field} aria-label="Task title" placeholder="Task title" autoFocus />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="details"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <Textarea {...field} value={field.value ?? ''} aria-label="Task details" placeholder="Details (optional)" />
              </FormControl>
            </FormItem>
          )}
        />
        <div className="grid gap-3 @md:grid-cols-2">
          <FormField
            control={form.control}
            name="assigneeID"
            render={({ field }) => (
              <FormItem>
                <Select value={field.value ?? UNASSIGNED} onValueChange={(value) => field.onChange(value === UNASSIGNED ? undefined : value)}>
                  <FormControl>
                    <SelectTrigger className="w-full" aria-label="Assignee">
                      <SelectValue placeholder="Assignee" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={UNASSIGNED}>Not Assigned</SelectItem>
                    {assigneeOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {currentUserId && field.value !== currentUserId && (
                  <Button type="button" variant="link" className="h-auto self-start p-0 text-xs" onClick={() => field.onChange(currentUserId)}>
                    Assign to me
                  </Button>
                )}
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="due"
            render={({ field }) => (
              <FormItem>
                <CalendarPopover defaultValue={field.value ?? null} onChange={field.onChange} aria-label="Due date" />
              </FormItem>
            )}
          />
        </div>
        <div className="flex justify-end gap-2">
          <CancelButton onClick={onCancel} disabled={isSaving} />
          <Button type="button" onClick={() => form.handleSubmit(add)()} loading={isSaving} disabled={isSaving}>
            Add Task
          </Button>
        </div>
      </div>
    </Form>
  )
}
