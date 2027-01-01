import { type ControlImplementationWhereInput, type ControlWhereInput, type GroupWhereInput, type RiskWhereInput, type SubcontrolWhereInput } from '@repo/codegen/src/schema'

export const groupContainsUsersWhere = (userIDs: string[]): GroupWhereInput => ({ hasUsersWith: [{ idIn: userIDs }] })

export const controlOwnedByUsersWhere = (userIDs: string[]): ControlWhereInput => ({ hasControlOwnerWith: [groupContainsUsersWhere(userIDs)] })

export const controlOwnedByUserWhere = (userId: string): ControlWhereInput => controlOwnedByUsersWhere([userId])

export const ANY_EXISTING_RECORD = { idNEQ: '' }

export const linkedToControlWhere = <TPredicate extends ControlWhereInput & SubcontrolWhereInput>(predicate: TPredicate) => {
  const linkedToControl = { hasControlsWith: [predicate] } satisfies RiskWhereInput satisfies ControlImplementationWhereInput
  const linkedToSubcontrol = { hasSubcontrolsWith: [predicate] } satisfies RiskWhereInput satisfies ControlImplementationWhereInput
  return { or: [linkedToControl, linkedToSubcontrol] }
}

export const hasLinkedControlWhere = () => linkedToControlWhere(ANY_EXISTING_RECORD)

export const noLinkedControlWhere = () => ({ not: hasLinkedControlWhere() })
