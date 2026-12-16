'use client'

import { useState } from 'react'
import { Search } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { Checkbox } from '@theopenlane/ui/checkbox'
import { Input } from '@theopenlane/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@theopenlane/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import { type AccessRow, type AccessSelection, type AccessVerb, canToggle, getDefaultSelection, getEffectiveAccess, getInheritedAccess, NO_ACCESS, setRowAccess } from '@/lib/oauth/consent-access'
import { NeverAllowed } from './never-allowed'

type AccessFilter = 'all' | 'write' | 'none'

const FILTERS: { value: AccessFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'write', label: 'Can write' },
  { value: 'none', label: 'No access' },
]

const VERBS: { verb: AccessVerb; label: string }[] = [
  { verb: 'read', label: 'Read' },
  { verb: 'write', label: 'Write' },
]

type AccessEditorProps = {
  rows: AccessRow[]
  selection: AccessSelection
  disabled: boolean
  onChange: (selection: AccessSelection) => void
}

export const AccessEditor: React.FC<AccessEditorProps> = ({ rows, selection, disabled, onChange }) => {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<AccessFilter>('all')

  const effective = (row: AccessRow) => getEffectiveAccess(row, rows, selection)
  const countFor = (verb: AccessVerb) => rows.filter((row) => effective(row)[verb]).length

  const term = search.trim().toLowerCase()
  const visibleRows = rows.filter((row) => {
    if (term && !row.label.toLowerCase().includes(term)) return false
    if (filter === 'write') return canToggle(row, 'write')
    if (filter === 'none') return !effective(row).read && !effective(row).write
    return true
  })

  const isInherited = (row: AccessRow, verb: AccessVerb) => getInheritedAccess(row, rows, selection)[verb]
  const togglableRows = (verb: AccessVerb) => visibleRows.filter((row) => canToggle(row, verb))

  const headerState = (verb: AccessVerb) => {
    const checked = visibleRows.filter((row) => effective(row)[verb]).length
    if (checked === 0) return false
    return checked === visibleRows.length ? true : 'indeterminate'
  }

  const toggle = (targets: AccessRow[], verb: AccessVerb, checked: boolean) => {
    const changes = targets.map((row) => [row.key, setRowAccess(row, selection[row.key] ?? NO_ACCESS, verb, checked)])
    onChange({ ...selection, ...Object.fromEntries(changes) })
  }

  const toggleColumn = (verb: AccessVerb) => {
    const targets = togglableRows(verb)
    toggle(targets, verb, !targets.every((row) => effective(row)[verb]))
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Input icon={<Search size={16} />} iconPosition="left" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search objects" aria-label="Search objects" />
        <Tabs variant="solid" panelless value={filter} onValueChange={(value) => setFilter(FILTERS.find((option) => option.value === value)?.value ?? 'all')} className="shrink-0">
          <TabsList aria-label="Filter objects">
            {FILTERS.map(({ value, label }) => (
              <TabsTrigger key={value} value={value}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <div className="overflow-hidden rounded-md border border-border">
        <Table className="text-sm" containerClassName="flex max-h-72 flex-col">
          <TableHeader className="sticky top-0 z-10 bg-card">
            <TableRow>
              <TableHead className="px-4 py-2 text-left">Object</TableHead>
              {VERBS.map(({ verb, label }) => (
                <TableHead key={verb} className="w-24 px-2 py-2">
                  <span className="flex items-center gap-2">
                    <Checkbox
                      aria-label={`${label} all`}
                      checked={headerState(verb)}
                      disabled={disabled || togglableRows(verb).every((row) => isInherited(row, verb))}
                      onCheckedChange={() => toggleColumn(verb)}
                    />
                    {label}
                  </span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.map((row) => (
              <TableRow key={row.key}>
                <TableCell className="px-4 py-2">
                  {row.label}
                  {row.includesDelete && <span className="block text-xs text-muted-foreground">Write includes delete</span>}
                </TableCell>
                {VERBS.map(({ verb, label }) => (
                  <TableCell key={verb} className="px-2 py-2">
                    {!canToggle(row, verb) && !effective(row)[verb] ? (
                      <span className="text-muted-foreground">
                        <span aria-hidden>—</span>
                        <span className="sr-only">{label} not requested</span>
                      </span>
                    ) : (
                      <Checkbox
                        aria-label={`${label} ${row.label}`}
                        checked={effective(row)[verb]}
                        disabled={disabled || !canToggle(row, verb) || isInherited(row, verb)}
                        onCheckedChange={(checked) => toggle([row], verb, checked === true)}
                      />
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {visibleRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={VERBS.length + 1} className="px-4 py-6 text-center text-muted-foreground">
                  No objects match
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <NeverAllowed />
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {countFor('read')} read · {countFor('write')} write
        </span>
        <Button type="button" variant="transparent" size="sm" className="px-0 underline underline-offset-2" disabled={disabled} onClick={() => onChange(getDefaultSelection(rows))}>
          Reset to defaults
        </Button>
      </div>
    </div>
  )
}
