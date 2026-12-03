import { ControlControlStatus, SubcontrolControlStatus, type GetRiskLinkedControlsQueryVariables } from '@repo/codegen/src/schema'

export const LINKED_CONTROLS_SECTION = 'linkedControls'

export const LINKED_CONTROLS_RELATED_SECTIONS = {
  controls: [LINKED_CONTROLS_SECTION],
  subcontrols: [LINKED_CONTROLS_SECTION],
} as const satisfies Readonly<Record<string, readonly string[]>>

export const linkedControlsWhere = (includeArchived: boolean): Pick<GetRiskLinkedControlsQueryVariables, 'controlWhere' | 'subcontrolWhere'> =>
  includeArchived
    ? {}
    : {
        controlWhere: { or: [{ statusNEQ: ControlControlStatus.ARCHIVED }, { statusIsNil: true }] },
        subcontrolWhere: { or: [{ statusNEQ: SubcontrolControlStatus.ARCHIVED }, { statusIsNil: true }] },
      }
