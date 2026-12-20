import { addDays } from 'date-fns'
import { KEYS, type Value } from 'platejs'
import { type TFollowUpItem } from './access-review-accounts'

const FOLLOW_UP_DUE_DAYS = 14

export type TAccessFollowUp = { assigneeID?: string; due: Date | null }

export const defaultFollowUpDue = (now: Date) => addDays(now, FOLLOW_UP_DUE_DAYS)

export const followUpChecklist = (items: TFollowUpItem[]): Value => items.map(({ text }) => ({ type: KEYS.p, indent: 1, listStyleType: KEYS.listTodo, checked: false, children: [{ text }] }))
