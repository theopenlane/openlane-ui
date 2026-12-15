'use client'

import React, { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'
import { Button } from '@theopenlane/ui/button'
import { Input } from '@theopenlane/ui/input'
import { Textarea } from '@theopenlane/ui/textarea'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@theopenlane/ui/form'
import { type CreateReviewInput } from '@repo/codegen/src/schema'
import { useCreateReview, useUpdateReview } from '@/lib/graphql-hooks/review'
import { ResponsibilityField } from '@/components/shared/crud-base/form-fields/responsibility-field'
import { buildResponsibilityPayload } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { REVIEW_DELEGATE, REVIEW_INTERNAL_OWNER } from '@/components/pages/protected/reviews/review-responsibility'
import useAssignReviewFormSchema, { type AssignReviewFormData } from './use-assign-review-form-schema'
import { useRiskReviewControls } from './use-risk-review-related'
import { buildRiskReviewTitle, type TRiskReviewRisk } from './risk-review-utils'

type TAssignReviewDialogProps = {
  risk: TRiskReviewRisk
  onClose: () => void
}

const AssignReviewDialog: React.FC<TAssignReviewDialogProps> = ({ risk, onClose }) => {
  const { successNotification, errorNotification } = useNotification()
  const [internalEditing, setInternalEditing] = useState<string | null>(null)
  const [defaultValues] = useState<AssignReviewFormData>(() => ({ title: buildRiskReviewTitle(risk), internalOwner: null, delegate: null, note: '' }))
  const { form } = useAssignReviewFormSchema(defaultValues)
  const controls = useRiskReviewControls(risk)
  const { mutateAsync: createReview, isPending } = useCreateReview()
  const { mutateAsync: updateReview } = useUpdateReview()

  const submit = async ({ title, internalOwner, delegate, note }: AssignReviewFormData) => {
    if (isPending) return

    try {
      const input: CreateReviewInput = {
        title,
        reportedAt: new Date().toISOString(),
        riskIDs: [risk.id],
        ...(controls.controlIDs.length > 0 ? { controlIDs: controls.controlIDs } : {}),
        ...(controls.subcontrolIDs.length > 0 ? { subcontrolIDs: controls.subcontrolIDs } : {}),
        ...buildResponsibilityPayload(REVIEW_INTERNAL_OWNER.fieldBaseName, internalOwner, { mode: 'create' }),
        ...buildResponsibilityPayload(REVIEW_DELEGATE.fieldBaseName, delegate, { mode: 'create', stringFieldName: REVIEW_DELEGATE.stringFieldName }),
      }
      const result = await createReview({ input })
      successNotification({ title: 'Review assigned' })
      const text = note?.trim()
      if (text) {
        await updateReview({ updateReviewId: result.createReview.review.id, input: { addComment: { text } } }).catch((error: unknown) =>
          errorNotification({ title: 'Note not posted', description: `The review was assigned, but its note could not be posted: ${parseErrorMessage(error)}` }),
        )
      }
      onClose()
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    }
  }

  const sharedResponsibilityProps = { isEditing: true, isEditAllowed: true, isCreate: true, internalEditing, setInternalEditing }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Assign Review</DialogTitle>
          <DialogDescription>{risk.name}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.stopPropagation()
              form.handleSubmit(submit)(event)
            }}
          >
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Title</FormLabel>
                  <FormControl>
                    <Input {...field} className="w-full" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <ResponsibilityField name="internalOwner" {...REVIEW_INTERNAL_OWNER} label="Owner" required {...sharedResponsibilityProps} />
              <ResponsibilityField name="delegate" {...REVIEW_DELEGATE} label="Delegate" {...sharedResponsibilityProps} />
            </div>
            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note</FormLabel>
                  <FormControl>
                    <Textarea {...field} value={field.value ?? ''} placeholder="Anything the reviewer should know. This is posted as a comment." />
                  </FormControl>
                </FormItem>
              )}
            />
            {controls.isError && <p className="text-sm text-destructive">Linked controls could not be loaded, so the review cannot be assigned yet.</p>}
            <DialogFooter>
              <CancelButton onClick={onClose} disabled={isPending} />
              <Button type="submit" loading={isPending} disabled={isPending || controls.isLoading || controls.isError}>
                Assign Review
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

export default AssignReviewDialog
