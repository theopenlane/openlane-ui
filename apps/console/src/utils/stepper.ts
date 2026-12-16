import type { Step, Stepper } from '@stepperize/react'

export const goToPrecedingStep = <T extends readonly Step[]>(stepper: Stepper<T>): void => {
  const precedingStep = stepper.steps[stepper.index - 1]
  if (precedingStep) stepper.goTo(precedingStep.id)
}
