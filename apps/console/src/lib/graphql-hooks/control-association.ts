import type { ControlImplementationListFieldsFragment, ControlObjectiveListFieldsFragment } from '@repo/codegen/src/schema'

// filters implementations, objectives and the like to one control or subcontrol
type ControlAssociationFilter = { hasSubcontrolsWith: [{ id: string }] } | { hasControlsWith: [{ id: string }] }

export const controlAssociationFilter = (controlId: string, subcontrolId?: string | null): ControlAssociationFilter =>
  subcontrolId ? { hasSubcontrolsWith: [{ id: subcontrolId }] } : { hasControlsWith: [{ id: controlId }] }

type TParentLinkCounts = Pick<ControlImplementationListFieldsFragment | ControlObjectiveListFieldsFragment, 'controls' | 'subcontrols'>

export const hasOtherParentLinks = ({ controls, subcontrols }: TParentLinkCounts): boolean => controls.totalCount + subcontrols.totalCount > 1
