import React from 'react'
import { ClipboardCheck, ListTree } from 'lucide-react'
import { type SlideoutMenuAction } from '@/components/shared/crud-base/slideout-header'

export const seeAllFieldsMenuAction = (onClick: () => void): SlideoutMenuAction => ({
  key: 'see-all-fields',
  label: 'See all fields',
  icon: <ListTree size={16} strokeWidth={2} />,
  onClick,
})

export const reviewFormMenuAction = (onClick: () => void): SlideoutMenuAction => ({
  key: 'review-form',
  label: 'Back to review form',
  icon: <ClipboardCheck size={16} strokeWidth={2} />,
  onClick,
})
