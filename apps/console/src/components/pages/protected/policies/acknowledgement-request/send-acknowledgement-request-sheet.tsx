'use client'

import { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { isCancelledError } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Link } from '@/components/shared/link/link'
import { defineStepper } from '@stepperize/react'
import { Button } from '@theopenlane/ui/button'
import { Form } from '@theopenlane/ui/form'
import { useWatch } from 'react-hook-form'
import { Sheet, SheetContent, SheetDescription } from '@theopenlane/ui/sheet'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import CancelDialog from '@/components/shared/cancel-dialog/cancel-dialog'
import { DisabledReasonTooltip } from '@/components/shared/disabled-reason-tooltip/disabled-reason-tooltip'
import { SlideoutHeader } from '@/components/shared/crud-base/slideout-header'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { StatusLine } from '@/components/shared/status-line/status-line'
import { StepHeader } from '@/components/shared/step-header/step-header'
import { useSurveyPreviewSender } from '@/components/shared/survey/survey-preview-handoff'
import {
  initialQuestionnaireEmailPickerState,
  questionnaireEmailBlockedReason,
  type QuestionnaireEmailPickerState,
} from '@/components/pages/protected/campaigns/questionnaire-email/questionnaire-email-template-picker'
import { useNotification } from '@/hooks/useNotification'
import { type TInternalPolicyDocument, useInternalPolicyDocumentsByIds } from '@/lib/graphql-hooks/internal-policy'
import { getHrefForObjectType } from '@/utils/getHrefForObjectType'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { formatTruncatedList, pluralizeWithCount } from '@/utils/strings'
import { AcknowledgementDetailsStep } from './acknowledgement-details-step'
import { AcknowledgementEmailStep } from './acknowledgement-email-step'
import { buildAcknowledgementSurvey } from './build-acknowledgement-survey'
import { AcknowledgementRecipientsStep } from './acknowledgement-recipients-step'
import { type TAcknowledgementRequestFormData, useAcknowledgementRequestFormSchema } from './use-acknowledgement-request-form-schema'
import { useCreateAcknowledgementCampaign } from './use-create-acknowledgement-campaign'
import { type TAcknowledgementRequestPhase, type TAcknowledgementRequestResult, useSendAcknowledgementRequest } from './use-send-acknowledgement-request'
import { type TDocumentPreparation, usePolicyDocumentPreparation } from './use-policy-document-preparation'

type TSendAcknowledgementRequestSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialPolicyIds?: string[]
}

type TDismissal = 'free' | 'guarded' | 'locked'

type TFormHandle = { abort: () => void }

type TFormProps = {
  initialPolicies: TInternalPolicyDocument[]
  onClose: () => void
  onRequestClose: () => void
  onDismissalChange: (dismissal: TDismissal) => void
  ref?: React.Ref<TFormHandle>
}

const { useStepper } = defineStepper([{ id: 'details' }, { id: 'recipients' }, { id: 'email' }])

type TStepId = ReturnType<typeof useStepper>['current']['id']

type TSubmitMode = 'draft' | 'send' | 'campaign'

type TSubmitPhase = 'preparing' | TAcknowledgementRequestPhase | 'campaign'

const DETAIL_FIELDS = ['policies', 'name', 'statement'] as const satisfies (keyof TAcknowledgementRequestFormData)[]
const SEND_FIELDS = [...DETAIL_FIELDS, 'dueDate'] as const satisfies (keyof TAcknowledgementRequestFormData)[]
const NO_POLICY_IDS: string[] = []
const MAX_LISTED_FAILURES = 5
const SHEET_TITLE = 'Send acknowledgment request'

const STEP_DESCRIPTIONS: Record<TStepId, string> = {
  details: 'Choose the policies to acknowledge and customize the acknowledgment statement. Save it for later or send it now.',
  recipients: 'Select recipients, optionally set a due date, and choose the email they receive.',
  email: 'Choose an existing email template or create one. Preview Campaign saves the acknowledgment request and a draft campaign you can review and launch.',
}

const PHASE_LABELS: Record<Exclude<TSubmitPhase, 'preparing'>, string> = {
  creating: 'Creating the acknowledgment request...',
  sending: 'Sending the acknowledgment request...',
  campaign: 'Creating the campaign...',
}

const QuestionnaireLink = ({ assessmentId }: { assessmentId: string }) => <Link href={getHrefForObjectType('assessments', { id: assessmentId })}>Open the questionnaire</Link>

type TPreparationStatusProps = {
  phase: TSubmitPhase | null
  preparation: TDocumentPreparation
  policyCount: number
  onRetry: () => void
}

const PreparationStatus = ({ phase, preparation, policyCount, onRetry }: TPreparationStatusProps) => {
  if (phase && phase !== 'preparing') return <StatusLine>{PHASE_LABELS[phase]}</StatusLine>
  if (preparation.status === 'preparing') {
    return (
      <StatusLine>
        Preparing policy PDFs ({preparation.exported} of {policyCount}). This can take up to a minute.
      </StatusLine>
    )
  }
  if (preparation.status === 'error') {
    return (
      <p className="text-sm text-destructive" role="alert">
        Could not prepare the policy PDFs: {parseErrorMessage(preparation.error)}{' '}
        <Button type="button" variant="link" onClick={onRetry}>
          Retry
        </Button>
      </p>
    )
  }
  return null
}

const SendAcknowledgementRequestForm = ({ initialPolicies, onClose, onRequestClose, onDismissalChange, ref }: TFormProps) => {
  const form = useAcknowledgementRequestFormSchema(initialPolicies)
  const stepper = useStepper()
  const router = useRouter()
  const [phase, setPhase] = useState<TSubmitPhase | null>(null)
  const [pickerState, setPickerState] = useState<QuestionnaireEmailPickerState>(() => initialQuestionnaireEmailPickerState())
  const abortRef = useRef<AbortController | null>(null)
  const isSubmittingRef = useRef(false)
  const policies = form.watch('policies')
  const emailTemplateID = useWatch({ control: form.control, name: 'emailTemplateID' })
  const { preparation, prefetchDocuments, prepareDocuments } = usePolicyDocumentPreparation(policies)
  const sendRequest = useSendAcknowledgementRequest()
  const createCampaign = useCreateAcknowledgementCampaign()
  const openSurveyPreview = useSurveyPreviewSender()
  const { successNotification, errorNotification } = useNotification()

  useImperativeHandle(ref, () => ({ abort: () => abortRef.current?.abort() }), [])
  useEffect(() => () => abortRef.current?.abort(), [])

  const stepId = stepper.current.id
  const isCustomizing = pickerState.customize
  const isSubmitting = phase !== null
  const isLocked = phase !== null && phase !== 'preparing'
  const hasWorkToLose = form.formState.isDirty || stepId !== 'details' || isCustomizing || pickerState.draft !== null || isSubmitting

  useEffect(() => {
    onDismissalChange(isLocked ? 'locked' : hasWorkToLose ? 'guarded' : 'free')
  }, [hasWorkToLose, isLocked, onDismissalChange])

  const notifyResult = ({ assessmentId, sendResult }: TAcknowledgementRequestResult) => {
    const link = <QuestionnaireLink assessmentId={assessmentId} />
    if (!sendResult) {
      successNotification({ title: 'Acknowledgment request saved', description: link })
      return
    }
    const { sent, failed } = sendResult
    successNotification({
      title: sent.length > 0 ? `Acknowledgment request sent to ${pluralizeWithCount(sent.length, 'recipient')}` : 'Acknowledgment request created',
      description: link,
    })
    if (failed.length > 0) {
      const failures = failed.map(({ email, reason }) => `${email} (${reason})`)
      errorNotification({
        title: `Could not send to ${pluralizeWithCount(failed.length, 'recipient')}`,
        description: `${formatTruncatedList(failures, failures.length, MAX_LISTED_FAILURES)}. The request was created, so you can send it to them again from the questionnaire.`,
      })
    }
  }

  const validateForSubmit = async (requireRecipients: boolean) => {
    if (!(await form.trigger(requireRecipients ? SEND_FIELDS : DETAIL_FIELDS))) {
      if (!(await form.trigger(DETAIL_FIELDS))) stepper.goTo('details')
      return false
    }
    if (requireRecipients && form.getValues('recipients').length === 0) {
      form.setError('recipients', { message: 'Add at least one recipient to send this request.' })
      stepper.goTo('recipients')
      return false
    }
    return true
  }

  const createDraftCampaign = async (assessmentId: string, signal: AbortSignal) => {
    signal.throwIfAborted()
    setPhase('campaign')
    const { name, recipients, dueDate, emailTemplateID } = form.getValues()
    const campaignId = await createCampaign({ assessmentId, name: name.trim(), recipients, dueDate, emailTemplateID }).catch((error: unknown) => {
      if (signal.aborted) return null
      errorNotification({
        title: 'Could not create the campaign',
        description: `${parseErrorMessage(error)} The acknowledgment request was saved, so you can send it from the questionnaire.`,
      })
      notifyResult({ assessmentId, sendResult: null })
      return null
    })
    if (signal.aborted) return
    onClose()
    if (!campaignId) return
    successNotification({ title: 'Campaign created', description: 'Review the campaign, then launch it to send the acknowledgment request.' })
    router.push(getHrefForObjectType('campaigns', { id: campaignId }))
  }

  const validateAndSubmit = async (mode: TSubmitMode) => {
    if (!(await validateForSubmit(mode !== 'draft'))) return

    const { name, statement, recipients, dueDate } = form.getValues()
    const isSend = mode === 'send'
    const controller = new AbortController()
    abortRef.current = controller
    setPhase('preparing')
    try {
      const documents = await prepareDocuments()
      const result = await sendRequest(
        { documents, name: name.trim(), statement: statement.trim(), recipients: isSend ? recipients : [], dueDate: isSend ? dueDate : null },
        { signal: controller.signal, onPhase: setPhase },
      )
      if (mode === 'campaign') {
        await createDraftCampaign(result.assessmentId, controller.signal)
        return
      }
      notifyResult(result)
      onClose()
    } catch (error) {
      if (controller.signal.aborted || isCancelledError(error)) return
      errorNotification({ title: 'Could not create the acknowledgment request', description: parseErrorMessage(error) })
    } finally {
      setPhase(null)
    }
  }

  const submit = async (mode: TSubmitMode) => {
    if (isSubmittingRef.current) return
    isSubmittingRef.current = true
    try {
      await validateAndSubmit(mode)
    } finally {
      isSubmittingRef.current = false
    }
  }

  const openPreview = () => {
    const { name, statement } = form.getValues()
    const opened = openSurveyPreview(async () => buildAcknowledgementSurvey({ title: name.trim(), statement: statement.trim(), documents: await prepareDocuments() }))
    if (!opened) errorNotification({ title: 'Could not open the preview', description: 'Allow pop-ups for this site and try again.' })
  }

  const goToRecipients = async () => {
    if (!(await form.trigger(DETAIL_FIELDS))) return
    prefetchDocuments()
    stepper.goTo('recipients')
  }

  const goToEmail = async () => {
    if (!(await validateForSubmit(true))) return
    prefetchDocuments()
    stepper.goTo('email')
  }

  const selectStep = (id: TStepId) => {
    if (isSubmitting || id === stepId) return
    const select = {
      details: () => stepper.goTo('details'),
      recipients: stepId === 'details' ? goToRecipients : () => stepper.goTo('recipients'),
      email: goToEmail,
    }[id]
    void select()
  }

  const goBack = () => stepper.goTo(stepId === 'email' ? 'recipients' : 'details')

  const primaryAction = {
    details: { label: 'Send now', run: goToRecipients },
    recipients: isCustomizing ? { label: 'Next', run: goToEmail } : { label: 'Create & send', run: () => submit('send') },
    email: { label: 'Preview Campaign', run: () => submit('campaign') },
  }[stepId]
  const primaryBlockedReason = stepId === 'email' ? questionnaireEmailBlockedReason(emailTemplateID, pickerState) : undefined

  return (
    <>
      <div className="sticky top-0 z-10 bg-secondary pt-3 pb-4">
        <SlideoutHeader
          title={SHEET_TITLE}
          formActions={
            <>
              <CancelButton onClick={onRequestClose} disabled={isLocked} />
              {!isCustomizing && (
                <Button type="button" variant="secondary" onClick={() => void submit('draft')} disabled={isSubmitting}>
                  Save draft
                </Button>
              )}
              {stepId !== 'details' && (
                <Button type="button" variant="secondary" icon={<ArrowLeft size={16} />} iconPosition="left" onClick={goBack} disabled={isSubmitting}>
                  Back
                </Button>
              )}
              <DisabledReasonTooltip reason={isSubmitting ? undefined : primaryBlockedReason}>
                <Button type="button" variant="primary" onClick={() => void primaryAction.run()} disabled={isSubmitting || !!primaryBlockedReason} loading={isSubmitting}>
                  {primaryAction.label}
                </Button>
              </DisabledReasonTooltip>
            </>
          }
        />
      </div>
      <div className="flex flex-col gap-4">
        <SheetDescription>{STEP_DESCRIPTIONS[stepId]}</SheetDescription>
        <StepHeader stepper={stepper} disabledIDs={isCustomizing ? [] : ['email']} onStepSelect={selectStep} />
        <PreparationStatus phase={phase} preparation={preparation} policyCount={policies.length} onRetry={prefetchDocuments} />
        <Form {...form}>
          {stepId === 'email' ? (
            <div className="min-w-0">
              <AcknowledgementEmailStep form={form} pickerState={pickerState} onPickerStateChange={setPickerState} />
            </div>
          ) : (
            <form className="min-w-0" onSubmit={(event) => event.preventDefault()}>
              {stepId === 'details' && <AcknowledgementDetailsStep form={form} />}
              {stepId === 'recipients' && <AcknowledgementRecipientsStep form={form} onPreview={openPreview} pickerState={pickerState} onPickerStateChange={setPickerState} />}
            </form>
          )}
        </Form>
      </div>
    </>
  )
}

const ClosableHeader = ({ onClose }: { onClose: () => void }) => (
  <div className="pt-3 pb-4">
    <SlideoutHeader title={SHEET_TITLE} onClose={onClose} />
  </div>
)

const SendAcknowledgementRequestContent = ({ initialPolicyIds, ...formProps }: Omit<TFormProps, 'initialPolicies'> & { initialPolicyIds: string[] }) => {
  const { policies, isPending, isPlaceholderData, isError } = useInternalPolicyDocumentsByIds(initialPolicyIds)
  const initialPolicies = useMemo(() => initialPolicyIds.flatMap((id) => policies.find((policy) => policy.id === id) ?? []), [initialPolicyIds, policies])
  const hasInitialPolicies = initialPolicyIds.length > 0

  if (hasInitialPolicies && isError) {
    return (
      <>
        <ClosableHeader onClose={formProps.onClose} />
        <SheetDescription>The selected policies could not be loaded. Please try again later.</SheetDescription>
      </>
    )
  }

  if (hasInitialPolicies && (isPending || isPlaceholderData)) {
    return (
      <>
        <ClosableHeader onClose={formProps.onClose} />
        <div className="flex flex-col gap-4" role="status" aria-live="polite" aria-label="Loading policies">
          <SheetDescription className="sr-only">Loading the selected policies.</SheetDescription>
          <Skeleton height={16} className="w-full max-w-[480px] rounded-md" />
          <Skeleton height={40} className="w-full rounded-md" />
          <Skeleton height={40} className="w-full rounded-md" />
          <Skeleton height={80} className="w-full rounded-md" />
        </div>
      </>
    )
  }

  return <SendAcknowledgementRequestForm initialPolicies={initialPolicies} {...formProps} />
}

export const SendAcknowledgementRequestSheet = ({ open, onOpenChange, initialPolicyIds = NO_POLICY_IDS }: TSendAcknowledgementRequestSheetProps) => {
  const [dismissal, setDismissal] = useState<TDismissal>('free')
  const [isConfirmingClose, setIsConfirmingClose] = useState(false)
  const formRef = useRef<TFormHandle>(null)

  const close = () => {
    formRef.current?.abort()
    setDismissal('free')
    setIsConfirmingClose(false)
    onOpenChange(false)
  }

  const requestClose = () => {
    if (dismissal === 'locked') return
    if (dismissal !== 'guarded') return close()
    formRef.current?.abort()
    setIsConfirmingClose(true)
  }

  return (
    <>
      <Sheet open={open} onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}>
        <SheetContent side="right" minWidth="40vw" initialWidth="60vw" className="pt-0">
          <SendAcknowledgementRequestContent ref={formRef} initialPolicyIds={initialPolicyIds} onClose={close} onRequestClose={requestClose} onDismissalChange={setDismissal} />
        </SheetContent>
      </Sheet>
      <CancelDialog isOpen={isConfirmingClose} onConfirm={close} onCancel={() => setIsConfirmingClose(false)} />
    </>
  )
}
