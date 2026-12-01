'use client'

import React from 'react'
import { ExternalLinkValue } from '@/components/shared/external-link/external-link-value'
import { formatDateTime } from '@/utils/date'
import { toUpperSnakeCase } from '@/utils/strings'
import { isRecord } from '@/utils/type-guards'

const URL_RE = /^(https?:\/\/|ghcr\.io\/|docker\.io\/|gcr\.io\/|registry\.)/i
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T/

export const isEmptyJsonValue = (val: unknown): boolean => {
  if (val === null || val === undefined) return true
  if (typeof val === 'string' && val.trim() === '') return true
  if (Array.isArray(val)) return val.length === 0 || val.every(isEmptyJsonValue)
  if (isRecord(val)) return Object.values(val).every(isEmptyJsonValue)
  return false
}

export const populatedJsonEntries = (value: Record<string, unknown>): [string, unknown][] => Object.entries(value).filter(([, v]) => !isEmptyJsonValue(v))

const formatPrimitive = (val: unknown): React.ReactNode => {
  if (typeof val === 'boolean') return val ? 'Yes' : 'No'
  if (typeof val === 'number') return String(val)
  if (typeof val === 'string') {
    if (ISO_DATE_RE.test(val)) return formatDateTime(val)
    if (URL_RE.test(val)) return <ExternalLinkValue value={val} fallback={val} />
    return val
  }
  return String(val)
}

export const JsonValue: React.FC<{ value: unknown }> = ({ value }) => {
  if (isEmptyJsonValue(value)) return null

  if (Array.isArray(value)) {
    const allPrimitive = value.every((v) => typeof v !== 'object' || v === null)
    if (allPrimitive) {
      return (
        <div className="text-sm">
          {value
            .filter((v) => !isEmptyJsonValue(v))
            .map(String)
            .join(', ')}
        </div>
      )
    }
    return (
      <div className="space-y-2">
        {value.map((item, i) => (
          <div key={i} className="border-l pl-3 ml-1">
            <JsonValue value={item} />
          </div>
        ))}
      </div>
    )
  }

  if (isRecord(value)) {
    return (
      <dl className="grid grid-cols-[minmax(120px,max-content)_1fr] gap-x-3 gap-y-1 text-sm">
        {populatedJsonEntries(value).map(([k, v]) => (
          <React.Fragment key={k}>
            <dt className="text-muted-foreground break-all">{k}</dt>
            <dd className="min-w-0 break-all">{typeof v === 'object' && v !== null ? <JsonValue value={v} /> : formatPrimitive(v)}</dd>
          </React.Fragment>
        ))}
      </dl>
    )
  }

  return <div className="text-sm">{formatPrimitive(value)}</div>
}

export const JsonFields: React.FC<{ value: Record<string, unknown> }> = ({ value }) => {
  const entries = populatedJsonEntries(value)
  if (entries.length === 0) {
    return <span className="text-muted-foreground italic text-sm">No populated fields</span>
  }
  return (
    <div className="space-y-4">
      {entries.map(([key, val]) => (
        <div key={key}>
          <div className="text-xs text-muted-foreground tracking-wide mb-2">{toUpperSnakeCase(key)}</div>
          <JsonValue value={val} />
        </div>
      ))}
    </div>
  )
}
