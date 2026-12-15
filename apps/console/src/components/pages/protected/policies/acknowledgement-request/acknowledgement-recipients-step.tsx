'use client'

import { type UseFormReturn, useWatch } from 'react-hook-form'
import { ClipboardList, ExternalLink } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { startOfToday } from 'date-fns'
import { CalendarPopover } from '@theopenlane/ui/calendar-popover'
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@theopenlane/ui/form'
import ObjectsChip from '@/components/shared/objects-chip/objects-chip'
import { ReadOnlyField } from '@/components/shared/read-only-field/read-only-field'
import { AssessmentRecipientSelect } from '@/components/shared/assessment-recipient-select/assessment-recipient-select'
import { QuestionnaireEmailModeOptions, type QuestionnaireEmailPickerState } from '@/components/pages/protected/campaigns/questionnaire-email/questionnaire-email-template-picker'
import { AcknowledgementSection, AcknowledgementSections } from './acknowledgement-section'
import { type TAcknowledgementRequestFormData } from './use-acknowledgement-request-form-schema'

type TAcknowledgementRecipientsStepProps = {
  form: UseFormReturn<TAcknowledgementRequestFormData>
  onPreview: () => void
  pickerState: QuestionnaireEmailPickerState
  onPickerStateChange: React.Dispatch<React.SetStateAction<QuestionnaireEmailPickerState>>
}

export const AcknowledgementRecipientsStep = ({ form, onPreview, pickerState, onPickerStateChange }: TAcknowledgementRecipientsStepProps) => {
  const { policies, name, statement } = form.getValues()
  const emailTemplateID = useWatch({ control: form.control, name: 'emailTemplateID' })

  return (
    <AcknowledgementSections>
      <AcknowledgementSection icon={ClipboardList} title="What will be sent">
        <div className="flex flex-col gap-3 rounded-lg border bg-muted/40 p-4">
          <div className="flex items-start justify-between gap-3">
            <ReadOnlyField label="Name">{name}</ReadOnlyField>
            <Button type="button" variant="secondary" icon={<ExternalLink size={14} />} iconPosition="left" onClick={onPreview}>
              Preview
            </Button>
          </div>
          <ReadOnlyField label="Policies">
            <div className="flex flex-wrap gap-2">
              {policies.map((policy) => (
                <ObjectsChip key={policy.id} name={policy.name} objectType="policies" />
              ))}
            </div>
          </ReadOnlyField>
          <ReadOnlyField label="Acknowledgment statement">
            <p className="whitespace-pre-line">{statement}</p>
          </ReadOnlyField>
        </div>
      </AcknowledgementSection>

      <AcknowledgementSection title="Recipients">
        <FormField
          control={form.control}
          name="recipients"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="sr-only">Recipients</FormLabel>
              <FormDescription>Each recipient gets a unique link to sign, so group addresses like team@yourcompany.com are not supported.</FormDescription>
              <FormControl>
                <AssessmentRecipientSelect value={field.value} onChange={field.onChange} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </AcknowledgementSection>

      <AcknowledgementSection title="Due date (optional)">
        <FormField
          control={form.control}
          name="dueDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="sr-only">Due date</FormLabel>
              <FormControl>
                <CalendarPopover field={field} disabledFrom={startOfToday()} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </AcknowledgementSection>

      <AcknowledgementSection title="Email">
        <QuestionnaireEmailModeOptions
          value={emailTemplateID}
          onChange={(id) => form.setValue('emailTemplateID', id, { shouldDirty: true })}
          state={pickerState}
          onStateChange={onPickerStateChange}
          systemDescription="Recipients receive the default acknowledgment email when you select Create & send."
          customizeDescription="Choose or create an email template. The request is set up as a campaign you can preview before launching."
        />
      </AcknowledgementSection>
    </AcknowledgementSections>
  )
}
