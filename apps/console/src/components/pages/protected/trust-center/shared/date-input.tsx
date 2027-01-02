'use client'

import { useMemo } from 'react'
import { CalendarPopover } from '@theopenlane/ui/calendar-popover'
import { parseDateOnly, toDateOnly } from '@/utils/date'

interface DateInputProps {
  id?: string
  labelId?: string
  name: string
  value: string
  onChange: (value: string) => void
}

const ignoreFieldEvent = () => undefined

export const DateInput = ({ id, labelId, name, value, onChange }: DateInputProps) => {
  const date = useMemo(() => parseDateOnly(value), [value])

  return (
    <CalendarPopover
      id={id}
      aria-labelledby={labelId}
      field={{ name, value: date, onChange: (next: Date | null) => onChange(next ? toDateOnly(next) : ''), onBlur: ignoreFieldEvent, ref: ignoreFieldEvent }}
    />
  )
}
