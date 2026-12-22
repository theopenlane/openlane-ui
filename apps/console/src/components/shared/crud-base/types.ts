import type { TMenuAction } from '@/components/shared/menu/menu-action-item'
import type React from 'react'
import { type ZodObject, type ZodRawShape } from 'zod'
import { type RenderFieldsProps } from './generic-sheet'

export interface TabConfig<TData, TUpdateInput extends object> {
  id: string
  label: string
  render: (props: RenderFieldsProps<TData, TUpdateInput>) => React.ReactNode
}

export interface StepConfig {
  id: string
  label: string
  schema: ZodObject<ZodRawShape>
  render: () => React.ReactNode
}

export type ViewEditMode<TData, TUpdateInput extends object> = { type: 'slideout' } | { type: 'tabbed'; tabs: TabConfig<TData, TUpdateInput>[] } | { type: 'full-page'; route: string }

export type TCreateOption = Pick<TMenuAction, 'key' | 'label' | 'icon'> & { onSelect?: () => void }

export type CreateMode = { type: 'slideout' } | { type: 'step-dialog'; steps: StepConfig[]; title?: string; dialogClassName?: string } | { type: 'full-page'; route: string }

export type BulkDeletePayload = {
  deletedIDs: string[]
  notDeletedIDs: string[]
  error?: string | null
}

export type BulkUpdatePayload = {
  updatedIDs: string[] | null
  notUpdatedIDs: string[]
  error?: string | null
}
