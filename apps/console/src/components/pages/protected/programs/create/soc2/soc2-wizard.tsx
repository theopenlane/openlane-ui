'use client'
import { defineStepper } from '@stepperize/react'
import { goToPrecedingStep } from '@/utils/stepper'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@theopenlane/ui/button'

import React, { useEffect } from 'react'
import { Separator } from '@theopenlane/ui/separator'
import { StepHeader } from '@/components/shared/step-header/step-header'
import SelectCategoryStep from '../shared/steps/select-category-step'
import TeamSetupStep from '../shared/steps/team-setup-step'
import StartTypeStep from '../shared/steps/start-type-step'
import { fullSchema, validateFullAndNotify, type WizardValues } from './soc2-wizard-config'
import { useNotification } from '@/hooks/useNotification'
import { type CreateProgramWithMembersInput, ProgramMembershipRole } from '@repo/codegen/src/schema'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { useCreateProgramWithMembers } from '@/lib/graphql-hooks/program'
import { addYears, getYear } from 'date-fns'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { useStandardsSelect } from '@/lib/graphql-hooks/standard'
import { useProgramWizardExitGuard } from '../shared/use-program-wizard-exit-guard'
import { PROGRAM_CREATE_HREF } from '@/constants/programs'
import { SOC_2_FRAMEWORK_NAME, SOC_2_REQUIRED_CATEGORY } from '@/constants/trust-services-category-names'

const today = new Date()
const oneYearFromToday = addYears(today, 1)
const currentYear = getYear(today)

const { useStepper } = defineStepper([
  { id: '0', label: 'Pick Categories' },
  { id: '1', label: 'Team Setup' },
  { id: '2', label: 'Access Control' },
])

export default function Soc2Wizard() {
  const { errorNotification, successNotification } = useNotification()
  const { mutateAsync: createProgram, isPending } = useCreateProgramWithMembers()
  const { setCrumbs } = React.use(BreadcrumbContext)
  const { data } = useStandardsSelect({ where: { shortNameEqualFold: SOC_2_FRAMEWORK_NAME } })

  const standardID = data?.standards?.edges?.[0]?.node?.id

  const stepper = useStepper()

  const methods = useForm<WizardValues>({
    resolver: zodResolver(fullSchema),
    mode: 'onChange',
    defaultValues: {
      categories: [SOC_2_REQUIRED_CATEGORY],
    },
  })

  const { exitWizard, navigateAfterSave, leaveDialog } = useProgramWizardExitGuard(methods.formState.isDirty || !stepper.isFirst)

  const handleSubmit = async () => {
    const data = methods.getValues()

    const programMembers =
      data.programMembers?.map((userId) => ({
        userID: userId,
        role: ProgramMembershipRole.MEMBER,
      })) ?? []

    const programAdmins =
      data.programAdmins?.map((userId) => ({
        userID: userId,
        role: ProgramMembershipRole.ADMIN,
      })) ?? []

    const input: CreateProgramWithMembersInput = {
      program: {
        name: `SOC2 - ${currentYear}`,
        programKindName: data.programKindName,
        startDate: today,
        endDate: oneYearFromToday,
        viewerIDs: data.viewerIDs,
        editorIDs: data.editorIDs,
        frameworkName: SOC_2_FRAMEWORK_NAME,
      },
      standardID,
      categories: data.categories,
      members: [...programMembers, ...programAdmins],
    }

    try {
      const resp = await createProgram({ input })
      successNotification({
        title: 'Program Created',
        description: `Your program has been successfully created`,
      })
      navigateAfterSave(`/programs/${resp.createProgramWithMembers.program.id}`)
    } catch (e) {
      const errorMessage = parseErrorMessage(e)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  const handleNext = async (e?: React.FormEvent<HTMLFormElement>) => {
    e?.preventDefault()
    if (!stepper.isLast) {
      let isValid: boolean
      if (stepper.current.id === '0') {
        isValid = await methods.trigger(['categories', 'standardID'])
      } else {
        isValid = await methods.trigger(['programAdmins', 'programMembers', 'viewerIDs', 'editorIDs'])
      }

      if (!isValid) return
      stepper.next()
    } else {
      const validAll = await validateFullAndNotify(methods, errorNotification)
      if (!validAll) return

      await handleSubmit()
    }
  }

  const handleBack = () => {
    if (stepper.isFirst) {
      exitWizard()
    } else {
      goToPrecedingStep(stepper)
    }
  }

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Compliance', href: '/programs' },
      { label: 'Programs', href: '/programs' },
      { label: 'Create', href: PROGRAM_CREATE_HREF },
      { label: 'SOC2', href: '/programs/create/soc2' },
    ])
  }, [setCrumbs])

  return (
    <>
      <div className="max-w-3xl mx-auto px-6 py-2">
        <StepHeader stepper={stepper} className="mb-6" />
        <Separator separatorClass="bg-card" />
        <FormProvider {...methods}>
          <form onSubmit={handleNext}>
            <div className="py-6">
              {stepper.match({
                0: () => <SelectCategoryStep />,
                1: () => <TeamSetupStep />,
                2: () => <StartTypeStep />,
              })}
              <div className="flex justify-between mt-8">
                <Button type="button" variant="secondary" onClick={handleBack} iconPosition="left">
                  Back
                </Button>
                <Button variant="primary" type="button" onClick={() => handleNext()} disabled={isPending} loading={isPending}>
                  {stepper.isLast ? 'Create' : 'Continue'}
                </Button>
              </div>
            </div>
          </form>
        </FormProvider>
      </div>
      {leaveDialog}
    </>
  )
}
