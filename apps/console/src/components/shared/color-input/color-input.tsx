import { Input } from '@theopenlane/ui/input'
import { Label } from '@theopenlane/ui/label'
import { cn } from '@theopenlane/ui/lib/utils'
import React, { memo, startTransition, useId, useState } from 'react'
import { normalizeHexColor } from '@/utils/normalizeHexColor'

interface ColorInputProps {
  label: string
  value: string | undefined
  onChange: (v: string) => void
  disabled?: boolean
  emptyLabel?: string
}

const SWATCH_FALLBACK = '#000000'

export const ColorInput = memo(({ label, value, onChange, disabled, emptyLabel }: ColorInputProps) => {
  const [draft, setDraft] = useState(value ?? '')
  const textInputId = useId()
  const [prevValue, setPrevValue] = useState(value)
  const [pendingEcho, setPendingEcho] = useState<string>()

  if (value !== prevValue) {
    setPrevValue(value)
    setPendingEcho(undefined)
    if ((value ?? '') !== pendingEcho && normalizeHexColor(draft) !== normalizeHexColor(value)) setDraft(value ?? '')
  }

  const propagate = (next: string) => {
    if (next === (value ?? '')) return
    setPendingEcho(next)
    startTransition(() => onChange(next))
  }

  const handleTextChange = (raw: string) => {
    setDraft(raw)
    if (!raw.trim()) {
      propagate('')
      return
    }
    const normalized = normalizeHexColor(raw)
    if (normalized) propagate(normalized)
  }

  const handleSwatchChange = (raw: string) => {
    setDraft(raw)
    propagate(raw)
  }

  const handleBlur = () => {
    if (!draft.trim()) {
      setDraft('')
      propagate('')
      return
    }
    const normalized = normalizeHexColor(draft)
    if (!normalized) {
      setDraft(value ?? '')
      return
    }
    setDraft(normalized)
    propagate(normalized)
  }

  const currentColor = normalizeHexColor(draft) ?? normalizeHexColor(value)
  const showEmptySwatch = !!emptyLabel && !currentColor

  return (
    <div className="flex flex-col gap-1 w-full">
      <Label htmlFor={textInputId} className="text-sm">
        {label}
      </Label>
      <div className="flex items-center gap-2 w-full border rounded-md px-2 bg-input">
        <div className="group relative size-6 shrink-0">
          <Input
            type="color"
            aria-label={label ? `${label} picker` : 'Color picker'}
            disabled={disabled}
            value={currentColor ?? SWATCH_FALLBACK}
            onChange={(e) => handleSwatchChange(e.target.value)}
            className={cn('w-6 h-6 p-0 border-none cursor-pointer rounded-full', showEmptySwatch && 'opacity-0')}
          />
          {showEmptySwatch && (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0.5 inset-y-1 rounded-xs border border-border bg-[repeating-linear-gradient(135deg,var(--color-muted-foreground)_0_1px,transparent_1px_4px)] group-has-[:focus-visible]:ring-2 group-has-[:focus-visible]:ring-ring"
            />
          )}
        </div>
        <Input
          id={textInputId}
          type="text"
          disabled={disabled}
          value={draft}
          maxLength={7}
          spellCheck={false}
          placeholder={emptyLabel ?? SWATCH_FALLBACK}
          onChange={(e) => handleTextChange(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
          className="flex-1 border-none p-0 bg-transparent"
        />
      </div>
    </div>
  )
})

ColorInput.displayName = 'ColorInput'
