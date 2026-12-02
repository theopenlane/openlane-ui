'use client'

import { type UseFormReturn } from 'react-hook-form'
import { FormField, FormItem, FormMessage } from '@repo/ui/form'
import { QuestionnaireEmailTemplateSource, type QuestionnaireEmailPickerState } from '@/components/pages/protected/campaigns/questionnaire-email/questionnaire-email-template-picker'
import { POLICY_ACKNOWLEDGEMENT_EMAIL_DRAFT } from './acknowledgement-email-defaults'
import { AcknowledgementSection, AcknowledgementSections } from './acknowledgement-section'
import { type TAcknowledgementRequestFormData } from './use-acknowledgement-request-form-schema'

type TAcknowledgementEmailStepProps = {
  form: UseFormReturn<TAcknowledgementRequestFormData>
  pickerState: QuestionnaireEmailPickerState
  onPickerStateChange: React.Dispatch<React.SetStateAction<QuestionnaireEmailPickerState>>
}

export const AcknowledgementEmailStep = ({ form, pickerState, onPickerStateChange }: TAcknowledgementEmailStepProps) => (
  <AcknowledgementSections>
    <AcknowledgementSection title="Email template">
      <FormField
        control={form.control}
        name="emailTemplateID"
        render={({ field }) => (
          <FormItem>
            <FormMessage />
            <QuestionnaireEmailTemplateSource
              value={field.value}
              onChange={(id) => form.setValue('emailTemplateID', id, { shouldDirty: true, shouldValidate: true })}
              state={pickerState}
              onStateChange={onPickerStateChange}
              defaultDraft={POLICY_ACKNOWLEDGEMENT_EMAIL_DRAFT}
              unselectedHint={null}
            />
          </FormItem>
        )}
      />
    </AcknowledgementSection>
  </AcknowledgementSections>
)
