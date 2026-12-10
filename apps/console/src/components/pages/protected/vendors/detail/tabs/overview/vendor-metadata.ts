import { type UpdateEntityInput } from '@repo/codegen/src/schema'
import { isRecord } from '@/utils/type-guards'
import { type TVendorMetadataEntry } from '../../../hooks/use-form-schema'

const toEntry = (key: string, value: unknown): TVendorMetadataEntry => {
  if (typeof value === 'string') return { key, kind: 'text', value }
  if (typeof value === 'number') return { key, kind: 'number', value }
  if (typeof value === 'boolean') return { key, kind: 'boolean', value }
  if (Array.isArray(value) || isRecord(value)) return { key, kind: 'json', value }
  return { key, kind: 'text', value: null }
}

const isBlankEntry = ({ key, value }: TVendorMetadataEntry) => !key.trim() && (value === null || value === '')

export const toVendorMetadataEntries = (metadata: unknown): TVendorMetadataEntry[] => (isRecord(metadata) ? Object.entries(metadata).map(([key, value]) => toEntry(key, value)) : [])

export const vendorMetadataKeyError = (entries: TVendorMetadataEntry[], index: number): string | undefined => {
  const entry = entries[index]
  if (!entry || isBlankEntry(entry)) return undefined
  const key = entry.key.trim()
  if (!key) return 'Key is required'
  return entries.some((other, otherIndex) => otherIndex !== index && other.key.trim() === key) ? 'Key must be unique' : undefined
}

export const unusedVendorMetadataKeys = (knownKeys: string[], entries: TVendorMetadataEntry[]): string[] => {
  const usedKeys = new Set(entries.map(({ key }) => key.trim()))
  return knownKeys.filter((key) => !usedKeys.has(key))
}

export const vendorMetadataError = (entries: TVendorMetadataEntry[] | null | undefined): string | undefined => {
  const message = (entries ?? []).map((_, index) => vendorMetadataKeyError(entries ?? [], index)).find(Boolean)
  return message && `Additional Info: ${message}`
}

export const vendorMetadataInput = (entries: TVendorMetadataEntry[] | null | undefined): Pick<UpdateEntityInput, 'vendorMetadata' | 'clearVendorMetadata'> => {
  const kept = (entries ?? []).filter((entry) => !isBlankEntry(entry))
  return kept.length ? { vendorMetadata: Object.fromEntries(kept.map(({ key, value }) => [key.trim(), value])) } : { clearVendorMetadata: true }
}
