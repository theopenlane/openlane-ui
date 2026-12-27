import { cn } from '@theopenlane/ui/lib/utils'
import { PROPERTY_ROW_CLASS_NAME } from '@/components/shared/property-row/property-row'

export type TFieldLayout = 'vertical' | 'horizontal' | 'property-row' | 'cell'

const FIELD_ITEM_LAYOUT_CLASS_NAMES: Record<TFieldLayout, string> = {
  vertical: '',
  horizontal: 'grid grid-cols-[auto_minmax(0,1fr)] items-center justify-items-end gap-x-4 space-y-0 narrow-rail:rail-row-stacked',
  'property-row': cn(PROPERTY_ROW_CLASS_NAME, 'grid-cols-[160px_minmax(0,1fr)] items-center space-y-0'),
  cell: '',
}

const FIELD_MESSAGE_LAYOUT_CLASS_NAMES: Record<TFieldLayout, string | undefined> = {
  vertical: undefined,
  horizontal: 'col-start-2 text-right narrow-rail:text-left',
  'property-row': 'col-start-2',
  cell: undefined,
}

const FIELD_LABEL_LAYOUT_CLASS_NAMES: Record<TFieldLayout, string | undefined> = {
  vertical: undefined,
  horizontal: 'mb-0!',
  'property-row': 'mb-0! text-sm font-normal',
  cell: 'mb-0!',
}

const COMPACT_DISPLAY_CLASS_NAME = 'py-0.5 -ml-1'

const FIELD_DISPLAY_LAYOUT_CLASS_NAMES: Record<TFieldLayout, string | undefined> = {
  vertical: undefined,
  horizontal: undefined,
  'property-row': COMPACT_DISPLAY_CLASS_NAME,
  cell: COMPACT_DISPLAY_CLASS_NAME,
}

export const fieldItemLayoutClassName = (layout: TFieldLayout = 'vertical'): string => FIELD_ITEM_LAYOUT_CLASS_NAMES[layout]

export const fieldMessageLayoutClassName = (layout: TFieldLayout = 'vertical'): string | undefined => FIELD_MESSAGE_LAYOUT_CLASS_NAMES[layout]

export const fieldDisplayLayoutClassName = (layout: TFieldLayout = 'vertical'): string | undefined => FIELD_DISPLAY_LAYOUT_CLASS_NAMES[layout]

export const fieldLabelLayoutClassName = (layout: TFieldLayout = 'vertical'): string | undefined => FIELD_LABEL_LAYOUT_CLASS_NAMES[layout]
