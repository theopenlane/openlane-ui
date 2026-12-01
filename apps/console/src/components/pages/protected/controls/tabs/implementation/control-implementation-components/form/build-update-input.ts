import { type UpdateControlImplementationInput } from '@repo/codegen/src/schema'
import { responsibilityInput } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'
import { dateOrClear, omit, orClear, richTextOrClear, type TFieldMappers } from '@/hooks/useDirtyInput'
import { CONTROL_IMPLEMENTATION_DELEGATE, CONTROL_IMPLEMENTATION_OWNER } from '@/components/pages/protected/control-implementations/control-implementation-responsibility'
import { type TFormData } from './use-form-schema'

export const CONTROL_IMPLEMENTATION_UPDATE_FIELDS = {
  title: orClear('clearTitle'),
  details: richTextOrClear('clearDetails'),
  implementationDate: dateOrClear('clearImplementationDate'),
  status: orClear('clearStatus'),
  tags: orClear('clearTags'),
  verified: orClear('clearVerified'),
  internalOwner: responsibilityInput(CONTROL_IMPLEMENTATION_OWNER),
  delegate: responsibilityInput(CONTROL_IMPLEMENTATION_DELEGATE),
  controlIDs: omit,
  subcontrolIDs: omit,
  id: omit,
  revision: omit,
} satisfies TFieldMappers<TFormData, UpdateControlImplementationInput>
