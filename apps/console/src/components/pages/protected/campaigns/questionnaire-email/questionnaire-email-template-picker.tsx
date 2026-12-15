'use client'

import React from 'react'
import { Lock, Pencil } from 'lucide-react'
import { Select, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { EmailTemplateSelectContent } from '../shared/email-template-select-content'
import { Tabs, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import { useCampaignEmailTemplateSelect } from '@/lib/graphql-hooks/email-template'
import { EmailTemplateType } from '@/lib/email-template-type'
import { InlineEmailTemplateCreator, type InlineEmailTemplateDraft } from '@/components/pages/protected/communications/email-templates/inline-email-template-creator'
import { ModeOption } from '../shared/mode-option'
import { isOneOf } from '@/utils/type-guards'

const TEMPLATE_SOURCES = ['existing', 'new'] as const
type TemplateSource = (typeof TEMPLATE_SOURCES)[number]
const isTemplateSource = isOneOf(TEMPLATE_SOURCES)

export type QuestionnaireEmailPickerState = { customize: boolean; source: TemplateSource | null; draft: InlineEmailTemplateDraft | null }

export const initialQuestionnaireEmailPickerState = ({ customize = false }: { customize?: boolean } = {}): QuestionnaireEmailPickerState => ({
  customize,
  source: null,
  draft: null,
})

export const questionnaireEmailBlockedReason = (value: string, { customize, source }: QuestionnaireEmailPickerState): string | undefined =>
  customize && (!value || source === 'new') ? 'Save the new email template, or choose an existing one.' : undefined

interface QuestionnaireEmailControlProps {
  value: string
  onChange: (emailTemplateID: string) => void
  state: QuestionnaireEmailPickerState
  onStateChange: React.Dispatch<React.SetStateAction<QuestionnaireEmailPickerState>>
  disabled?: boolean
}

interface QuestionnaireEmailModeOptionsProps extends QuestionnaireEmailControlProps {
  systemDescription?: string
  customizeDescription?: string
}

export const QuestionnaireEmailModeOptions: React.FC<QuestionnaireEmailModeOptionsProps> = ({
  value,
  onChange,
  state,
  onStateChange,
  disabled,
  systemDescription = 'Recipients receive the default questionnaire email.',
  customizeDescription = 'Choose or create a questionnaire email template.',
}) => {
  const selectSystemEmail = () => {
    onStateChange((current) => ({ ...current, customize: false, source: null }))
    if (value) onChange('')
  }

  return (
    <div role="radiogroup" aria-label="Questionnaire email" className="grid grid-cols-2 gap-3">
      <ModeOption icon={<Lock size={18} />} title="System email" description={systemDescription} selected={!state.customize} disabled={disabled} onSelect={selectSystemEmail} />
      <ModeOption
        icon={<Pencil size={18} />}
        title="Customize email"
        description={customizeDescription}
        selected={state.customize}
        disabled={disabled}
        onSelect={() => onStateChange((current) => ({ ...current, customize: true }))}
      />
    </div>
  )
}

interface QuestionnaireEmailTemplateSourceProps extends QuestionnaireEmailControlProps {
  defaultDraft?: InlineEmailTemplateDraft
  unselectedHint?: string | null
}

export const QuestionnaireEmailTemplateSource: React.FC<QuestionnaireEmailTemplateSourceProps> = ({
  value,
  onChange,
  state,
  onStateChange,
  disabled,
  defaultDraft,
  unselectedHint = 'Until you pick a template, recipients receive the system email.',
}) => {
  const { source, draft } = state
  const setSource = (next: TemplateSource) => onStateChange((current) => ({ ...current, source: next }))
  const { emailTemplateOptions, isLoading, isSuccess, isPlaceholderData } = useCampaignEmailTemplateSelect({ type: EmailTemplateType.QUESTIONNAIRE, ensureId: value })
  const hasNoTemplates = !value && isSuccess && !isPlaceholderData && emailTemplateOptions.length === 0
  const activeSource = source ?? (hasNoTemplates ? 'new' : 'existing')

  const handleCreated = (emailTemplateID: string) => {
    onChange(emailTemplateID)
    onStateChange((current) => ({ ...current, source: 'existing', draft: null }))
  }

  return (
    <div className="flex flex-col gap-4">
      <Tabs panelless variant="solid" value={activeSource} onValueChange={(next) => isTemplateSource(next) && setSource(next)}>
        <TabsList className="w-fit">
          <TabsTrigger value="existing">Choose existing</TabsTrigger>
          <TabsTrigger value="new">Create new</TabsTrigger>
        </TabsList>
      </Tabs>

      {activeSource === 'existing' ? (
        <Select key={value || 'empty'} value={value || undefined} onValueChange={onChange} disabled={disabled}>
          <SelectTrigger className="w-full" aria-label="Questionnaire email template">
            <SelectValue placeholder="Select a questionnaire email template" />
          </SelectTrigger>
          <EmailTemplateSelectContent options={emailTemplateOptions} isLoading={isLoading} emptyText="No questionnaire email templates yet. Use Create new to add one." />
        </Select>
      ) : (
        <InlineEmailTemplateCreator
          type={EmailTemplateType.QUESTIONNAIRE}
          draft={draft}
          defaultDraft={defaultDraft}
          onDraftChange={(next) => onStateChange((current) => ({ ...current, source: current.source ?? 'new', draft: next }))}
          onCreated={handleCreated}
          onCancel={() => onStateChange((current) => ({ ...current, source: 'existing', draft: null }))}
        />
      )}

      {!value && activeSource === 'existing' && unselectedHint && <p className="text-xs text-muted-foreground">{unselectedHint}</p>}
    </div>
  )
}

export const QuestionnaireEmailTemplatePicker: React.FC<QuestionnaireEmailControlProps> = (props) => (
  <div className="flex flex-col gap-4">
    <QuestionnaireEmailModeOptions {...props} />
    {props.state.customize && <QuestionnaireEmailTemplateSource {...props} />}
  </div>
)
