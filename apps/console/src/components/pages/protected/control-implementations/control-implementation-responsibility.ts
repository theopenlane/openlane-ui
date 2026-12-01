import { type UpdateControlImplementationInput } from '@repo/codegen/src/schema'
import { responsibilityTargetFor } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'

const controlImplementationResponsibilityTarget = responsibilityTargetFor<UpdateControlImplementationInput>()

export const CONTROL_IMPLEMENTATION_OWNER = controlImplementationResponsibilityTarget('internalOwner')
export const CONTROL_IMPLEMENTATION_DELEGATE = controlImplementationResponsibilityTarget('delegate', 'delegateName')
