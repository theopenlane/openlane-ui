import { useRouter } from 'next/navigation'
import { useLeaveGuard } from '@/hooks/useLeaveGuard'
import { PROGRAM_CREATE_HREF } from '@/constants/programs'

const PROGRAM_WIZARD_EXIT_COPY = {
  title: 'Exit Program Creation',
  description: 'Are you sure you want to exit Program Creation? Your progress will be lost.',
  confirmationText: 'Exit',
}

export const useProgramWizardExitGuard = (hasProgress: boolean) => {
  const router = useRouter()
  const leaveGuard = useLeaveGuard(hasProgress, PROGRAM_WIZARD_EXIT_COPY)

  return { ...leaveGuard, exitWizard: () => router.push(PROGRAM_CREATE_HREF) }
}
