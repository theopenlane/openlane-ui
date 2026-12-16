import { Eye, Pencil, type LucideIcon } from 'lucide-react'
import { formatTruncatedList, pluralizeWithCount } from '@/utils/strings'
import { type AccessRow, type AccessSelection, type AccessVerb, getEffectiveAccess } from '@/lib/oauth/consent-access'
import { NeverAllowed } from './never-allowed'

const MAX_NAMES = 5

type AccessSummaryProps = {
  rows: AccessRow[]
  selection: AccessSelection
}

const describeObjects = (labels: string[]) => formatTruncatedList(labels, labels.length, MAX_NAMES)

const VerbRow: React.FC<{ icon: LucideIcon; label: string; granted: AccessRow[]; note?: string }> = ({ icon: Icon, label, granted, note }) => {
  const all = granted.find((row) => row.isAllObjects)
  const summary = all ? 'All objects' : granted.length > 0 ? pluralizeWithCount(granted.length, 'object') : 'No access'

  return (
    <div className="flex gap-3 px-4 py-3">
      <Icon size={16} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0 grow space-y-0.5 text-sm">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-medium">{label}</span>
          <span className="shrink-0 text-muted-foreground">{summary}</span>
        </div>
        {granted.length > 0 && <p className="text-muted-foreground">{all ? all.label : describeObjects(granted.map((row) => row.label))}</p>}
        {note && <p className="text-muted-foreground">{note}</p>}
      </div>
    </div>
  )
}

export const AccessSummary: React.FC<AccessSummaryProps> = ({ rows, selection }) => {
  const grantedFor = (verb: AccessVerb) => rows.filter((row) => getEffectiveAccess(row, rows, selection)[verb])
  const writable = grantedFor('write')
  const deletable = writable.filter((row) => row.includesDelete)

  return (
    <div className="rounded-md border border-border">
      <VerbRow icon={Eye} label="Read" granted={grantedFor('read')} />
      <VerbRow icon={Pencil} label="Write" granted={writable} note={deletable.length > 0 ? `Includes deleting: ${describeObjects(deletable.map((row) => row.label))}` : undefined} />
      <NeverAllowed />
    </div>
  )
}
