'use client'

import React, { use, useEffect, useState } from 'react'
import { defineStepper, type Step } from '@stepperize/react'
import { useForm, FormProvider, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@theopenlane/ui/button'
import { cn } from '@theopenlane/ui/lib/utils'
import { Separator } from '@theopenlane/ui/separator'
import { StepHeader } from '@/components/shared/step-header/step-header'
import AdvancedSetupStep1 from './advanced-setup-steps/advanced-setup-step1'
import AdvancedSetupStep2 from './advanced-setup-steps/advanced-setup-step2'
import AdvancedSetupStep3 from './advanced-setup-steps/advanced-setup-step3'
import AdvancedSetupStep4 from './advanced-setup-steps/advanced-setup-step4'
import AdvancedSetupStep5 from './advanced-setup-steps/advanced-setup-step5'
import { categoriesStepSchema, fullSchema, step1Schema, step2Schema, step3Schema, step4Schema, validateFullAndNotify, validateStepAndNotify, type WizardValues } from './advanced-setup-wizard-config'
import { type CreateProgramWithMembersInput, ProgramMembershipRole } from '@repo/codegen/src/schema'
import { useNotification } from '@/hooks/useNotification'
import { useCreateProgramWithMembers } from '@/lib/graphql-hooks/program'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { addYears } from 'date-fns'
import { AdvancedSetupFormSummary } from './advanced-setup-form-summary'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import SelectCategoryStep from '../shared/steps/select-category-step'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { PROGRAM_KIND } from '../shared/program-kind'
import { useOrgMemberPermissions } from '@/lib/authz/use-org-member-permissions'
import MembersInviteSheet from '@/components/pages/protected/user-management/members/sidebar/members-invite-sheet'
import { isSoc2Framework } from '@/constants/trust-services-categories'
import { ObjectTypeObjects } from '@/components/shared/object-association/object-association-config'
import { useAssociationChanges } from '@/components/shared/object-association/picker/use-association-changes'
import { SOC_2_REQUIRED_CATEGORY } from '@/constants/trust-services-category-names'

const today = new Date()
const oneYearFromToday = addYears(today, 1)

const ASSOCIATION_STEP_ID = '5'

const { useStepper } = defineStepper([
  { id: '0', label: 'Select a Program Type', schema: step1Schema },
  { id: '1', label: 'General Information', schema: step2Schema },
  { id: '2', label: 'Select SOC 2 Categories', schema: categoriesStepSchema },
  { id: '3', label: 'Auditors', schema: step3Schema },
  { id: '4', label: 'Add Team Members', schema: step4Schema },
  { id: ASSOCIATION_STEP_ID, label: 'Associate Existing Objects' },
])

const AdvancedSetupWizard = () => {
  const { errorNotification, successNotification } = useNotification()
  const { mutateAsync: createProgram, isPending } = useCreateProgramWithMembers()
  const router = useRouter()
  const searchParams = useSearchParams()
  const defaultFrameworks = searchParams.getAll('frameworks')
  const [summaryData, setSummaryData] = useState<WizardValues>({} as WizardValues)
  const { setCrumbs } = use(BreadcrumbContext)
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const [isMemberSheetOpen, setIsMemberSheetOpen] = useState(false)
  const { canInvite } = useOrgMemberPermissions()

  const associations = useAssociationChanges()

  const stepper = useStepper()

  const form = useForm<WizardValues>({
    resolver: zodResolver(fullSchema),
    mode: 'onChange',
    defaultValues: {
      name: '',
      description: '',
      startDate: today,
      endDate: oneYearFromToday,
      auditPartnerName: '',
      auditFirm: '',
      auditPartnerEmail: '',
      programAdmins: [],
      programMembers: [],
      editAccessGroups: [],
      readOnlyGroups: [],
      categories: [SOC_2_REQUIRED_CATEGORY],
      ...(defaultFrameworks.length > 0 ? { programKindName: PROGRAM_KIND.FRAMEWORK } : {}),
    },
  })

  const framework = useWatch({ control: form.control, name: 'framework' })

  const hasSoc2Framework = isSoc2Framework(framework)

  const disabledIDs = hasSoc2Framework ? [] : ['2']

  const handleNext = async () => {
    if (!stepper.isLast) {
      const valid = await validateStepAndNotify(form, stepper.current.id, errorNotification)
      if (!valid) return

      let nextStepIndex = stepper.steps.findIndex((s) => s.id === stepper.current.id) + 1
      while (disabledIDs.includes(stepper.steps[nextStepIndex]?.id)) {
        nextStepIndex++
      }

      const nextStep = stepper.steps[nextStepIndex]
      if (nextStep) {
        stepper.goTo(nextStep.id)
      }
    } else {
      const validAll = await validateFullAndNotify(form, errorNotification)
      if (!validAll) return
      await handleFormSubmit()
    }
  }

  const handleBack = () => {
    if (stepper.isFirst) {
      setShowExitConfirm(true)
      return
    }

    let prevStepIndex = stepper.steps.findIndex((s) => s.id === stepper.current.id) - 1
    while (disabledIDs.includes(stepper.steps[prevStepIndex]?.id)) {
      prevStepIndex--
    }

    const prevStep = stepper.steps[prevStepIndex]
    if (prevStep) {
      stepper.goTo(prevStep.id)
    }
  }

  const handleFormSubmit = async () => {
    const values = form.getValues()
    const parsed = fullSchema.safeParse(values)
    if (!parsed.success) {
      errorNotification({
        title: 'Form Invalid',
        description: 'Please review fields highlighted in previous steps.',
      })
      return
    }

    const data = parsed.data

    const programMembers =
      data.programMembers?.map((member) => ({
        userID: member.user.id,
        role: ProgramMembershipRole.MEMBER,
      })) ?? []

    const programAdmins =
      data.programAdmins?.map((admin) => ({
        userID: admin.user.id,
        role: ProgramMembershipRole.ADMIN,
      })) ?? []

    const startDate = data.startDate instanceof Date ? data.startDate.toISOString() : data.startDate
    const endDate = data.endDate instanceof Date ? data.endDate.toISOString() : data.endDate

    const input: CreateProgramWithMembersInput = {
      program: {
        name: data.name || '',
        description: data.description,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        programKindName: data.programKindName,
        auditor: data.auditPartnerName,
        auditorEmail: data.auditPartnerEmail || undefined,
        auditFirm: data.auditFirm,
        riskIDs: associations.getAddedIds(ObjectTypeObjects.RISK),
        internalPolicyIDs: associations.getAddedIds(ObjectTypeObjects.INTERNAL_POLICY),
        procedureIDs: associations.getAddedIds(ObjectTypeObjects.PROCEDURE),
        frameworkName: data.framework,
        viewerIDs: data?.readOnlyGroups?.map((g) => g.id),
        editorIDs: data?.editAccessGroups?.map((g) => g.id),
      },
      categories: hasSoc2Framework ? data.categories : undefined,
      members: [...programMembers, ...programAdmins],
      standardID: data.standardID,
    }

    try {
      const resp = await createProgram({ input })
      successNotification({
        title: 'Program Created',
        description: `Your program, ${data.name}, has been successfully created`,
      })
      router.push(`/programs/${resp.createProgramWithMembers.program.id}`)
    } catch (e) {
      const errorMessage = parseErrorMessage(e)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  const isAssociationStep = stepper.current.id === ASSOCIATION_STEP_ID

  const currentIndex = stepper.steps.findIndex((item: Step) => item.id === stepper.current.id)

  useEffect(() => {
    setSummaryData(form.getValues() as WizardValues)
  }, [currentIndex, form])

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Compliance', href: '/programs' },
      { label: 'Programs', href: '/programs' },
      { label: 'Create', href: '/programs/create' },
      { label: 'Advanced Setup', href: '/programs/create/advanced-setup' },
    ])
  }, [setCrumbs])

  return (
    <>
      <div className="max-w-6xl mx-auto px-6 py-2">
        <StepHeader stepper={stepper} disabledIDs={disabledIDs} className="mb-6" />
        <Separator separatorClass="bg-card" />
        <FormProvider key={stepper.current.id} {...form}>
          <div className={cn('py-6 flex flex-col gap-8', isAssociationStep ? 'xl:flex-row' : 'lg:flex-row lg:gap-16')}>
            <div className="flex min-w-0 flex-col flex-1">
              {stepper.match({
                0: () => <AdvancedSetupStep1 />,
                1: () => <AdvancedSetupStep2 defaultFramework={defaultFrameworks[0]} />,
                2: () => <SelectCategoryStep />,
                3: () => <AdvancedSetupStep3 />,
                4: () => <AdvancedSetupStep4 />,
                5: () => <AdvancedSetupStep5 associations={associations} />,
              })}

              <div className="flex justify-between mt-8">
                <Button variant="secondary" onClick={handleBack} iconPosition="left">
                  Back
                </Button>
                <Button variant="primary" onClick={handleNext} disabled={isPending} loading={isPending}>
                  {stepper.isLast ? 'Create' : 'Continue'}
                </Button>
              </div>
            </div>
            <div className="flex flex-col items-center">
              {stepper.current.id === '4' && canInvite && (
                <>
                  <div className="w-full flex justify-end">
                    <Button variant="secondary" type="button" onClick={() => setIsMemberSheetOpen(true)} iconPosition="left">
                      Invite member
                    </Button>
                  </div>
                  <MembersInviteSheet isMemberSheetOpen={isMemberSheetOpen} setIsMemberSheetOpen={setIsMemberSheetOpen} />
                </>
              )}
              <AdvancedSetupFormSummary summaryData={summaryData} associations={associations} isAssociationStep={isAssociationStep} />
            </div>
          </div>
        </FormProvider>
      </div>

      <ConfirmationDialog
        open={showExitConfirm}
        onOpenChange={setShowExitConfirm}
        onConfirm={() => router.push('/programs/create')}
        title="Exit Program Creation"
        description="Are you sure you want to exit Program Creation? You can't undo this."
        confirmationText="Exit"
      />
    </>
  )
}

export default AdvancedSetupWizard
