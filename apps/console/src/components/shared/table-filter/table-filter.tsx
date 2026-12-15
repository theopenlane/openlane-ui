import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type FilterField, type WhereCondition } from '@/types'
import { Filter, ChevronDown, CalendarIcon, X } from 'lucide-react'
import { format } from 'date-fns'
import { Input } from '@theopenlane/ui/input'
import { Switch } from '@theopenlane/ui/switch'
import { Popover, PopoverContent, PopoverTrigger } from '@theopenlane/ui/popover'
import { Button } from '@theopenlane/ui/button'
import { cn } from '@theopenlane/ui/lib/utils'
import { Calendar } from '@theopenlane/ui/calendar'
import type { DateRange } from 'react-day-picker'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@theopenlane/ui/dropdown-menu'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@radix-ui/react-accordion'
import { type TableKeyValue } from '@theopenlane/ui/table-key'
import { Separator as Hr } from '@theopenlane/ui/separator'
import {
  saveFilters,
  loadFilters,
  type TFilterState,
  type TFilterValue,
  saveQuickFilters,
  loadQuickFilter,
  clearFilters,
  markClearedDefaults,
  withoutClearedDefaults,
  clearQuickFilters,
  getFiltersUpdatedEvent,
  pickDeclaredFilterKeys,
} from '@/components/shared/table-filter/filter-storage.ts'
import Slider from '../slider/slider'
import { Checkbox } from '@theopenlane/ui/checkbox'
import { getActiveFilterCount, getQuickFiltersWhereCondition, getWhereCondition, type TQuickFilter } from '@/components/shared/table-filter/table-filter-helper.ts'
import { DropdownSearchField } from '../filter-components/dropdown-search-field'
import { DropdownSearchMultiselect } from '../filter-components/dropdown-search-multiselect-field'
import { useOrganization } from '@/hooks/useOrganization'
import { useSession } from 'next-auth/react'
import { useTableFilterReporter } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { isNullFilterValue, NULL_FILTER_OPTIONS, type TNullState } from '@/components/shared/table-filter/null-filter.ts'

type TTableFilterProps = {
  filterFields: FilterField[]
  pageKey?: TableKeyValue
  onFilterChange?: (whereCondition: WhereCondition) => void
  quickFilters?: TQuickFilter[]
  additionalActiveFilterCount?: number
  defaultFilterValues?: TFilterState
}

const EMPTY_QUICK_FILTERS: TQuickFilter[] = []
const ANY_RADIO_OPTION: NonNullable<FilterField['radioOptions']>[number] = { value: undefined, label: 'Any' }

const TableFilterComponent: React.FC<TTableFilterProps> = ({
  filterFields: filterFieldsProp,
  pageKey,
  onFilterChange,
  quickFilters = EMPTY_QUICK_FILTERS,
  additionalActiveFilterCount = 0,
  defaultFilterValues,
}) => {
  const { currentOrgId } = useOrganization()
  const { status: sessionStatus } = useSession()
  const [filterFields, setFilterFields] = useState(filterFieldsProp)
  useEffect(() => {
    setFilterFields((prev) => {
      if (JSON.stringify(prev) !== JSON.stringify(filterFieldsProp)) {
        return filterFieldsProp
      }
      return prev
    })
  }, [filterFieldsProp])

  const [values, setValues] = useState<TFilterState>({})
  const [open, setOpen] = useState(false)
  const [activeQuickFilters, setActiveQuickFilters] = useState<TQuickFilter[]>(quickFilters)
  const userEditedRef = useRef(false)
  const initializedContextRef = useRef<string | null>(null)
  const activeFilterCount = useMemo(() => getActiveFilterCount(values, activeQuickFilters) + additionalActiveFilterCount, [values, activeQuickFilters, additionalActiveFilterCount])
  const storageEnabled = Boolean(pageKey)

  const filterReporter = useTableFilterReporter()

  const emitFilters = useCallback(
    (filterState: TFilterState) => {
      filterReporter?.reportFilterCount(getActiveFilterCount(filterState, []))
      onFilterChange?.(getWhereCondition(filterState, filterFields))
    },
    [filterReporter, onFilterChange, filterFields],
  )

  const emitQuickFilter = useCallback(
    (quickFilter: TQuickFilter) => {
      filterReporter?.reportFilterCount(1)
      onFilterChange?.(getQuickFiltersWhereCondition(quickFilter))
    },
    [filterReporter, onFilterChange],
  )

  useEffect(() => {
    if (!storageEnabled || !pageKey) {
      emitFilters({})
      return
    }

    if (sessionStatus === 'loading') return

    const contextKey = `${pageKey}:${currentOrgId ?? ''}`
    if (initializedContextRef.current !== contextKey) {
      initializedContextRef.current = contextKey
      userEditedRef.current = false
    }

    if (userEditedRef.current) {
      setActiveQuickFilters((prev) => {
        const activeKey = prev.find((f) => f.isActive)?.key
        const next = quickFilters.map((f) => ({ ...f, isActive: f.key === activeKey }))
        return JSON.stringify(prev) === JSON.stringify(next) ? prev : next
      })
      return
    }

    setValues({})
    setActiveQuickFilters(quickFilters)

    const savedQuickFilter = loadQuickFilter(pageKey, quickFilters, currentOrgId)
    const saved = loadFilters(pageKey, filterFields, currentOrgId)

    if (savedQuickFilter) {
      const updatedFilters = quickFilters.map((f) => ({
        ...f,
        isActive: f.key === savedQuickFilter.key,
      }))

      setActiveQuickFilters((prev) => {
        const isSame = JSON.stringify(prev) === JSON.stringify(updatedFilters)
        return isSame ? prev : updatedFilters
      })
      emitQuickFilter(savedQuickFilter)
    } else if (saved && Object.keys(saved).length > 0) {
      const restored = withoutClearedDefaults(saved)
      setValues((prev) => {
        const isSame = JSON.stringify(prev) === JSON.stringify(restored)
        return isSame ? prev : restored
      })
      emitFilters(restored)
    } else if (defaultFilterValues && Object.keys(defaultFilterValues).length > 0) {
      setValues((prev) => {
        const isSame = JSON.stringify(prev) === JSON.stringify(defaultFilterValues)
        return isSame ? prev : defaultFilterValues
      })
      emitFilters(defaultFilterValues)
    } else {
      emitFilters({})
    }
  }, [pageKey, filterFields, quickFilters, emitFilters, emitQuickFilter, storageEnabled, defaultFilterValues, currentOrgId, sessionStatus])

  useEffect(() => {
    if (!storageEnabled || !pageKey) return
    const declaredKeys = new Set(filterFields.map((f) => f.key))

    const listener = (e: CustomEvent) => {
      const cleaned = withoutClearedDefaults(pickDeclaredFilterKeys(e.detail as TFilterState, declaredKeys, pageKey))

      userEditedRef.current = true
      setActiveQuickFilters((prev) => (prev.some((qf) => qf.isActive) ? prev.map((qf) => ({ ...qf, isActive: false })) : prev))
      clearQuickFilters(pageKey, currentOrgId)

      setValues((prev) => {
        const isSame = JSON.stringify(prev) === JSON.stringify(cleaned)
        return isSame ? prev : cleaned
      })
      emitFilters(cleaned)
    }

    const eventName = getFiltersUpdatedEvent(pageKey, currentOrgId)
    window.addEventListener(eventName, listener as EventListener)
    return () => window.removeEventListener(eventName, listener as EventListener)
  }, [pageKey, filterFields, emitFilters, storageEnabled, currentOrgId])

  const getActiveQuickFilter = useCallback(() => activeQuickFilters.find((f) => f.isActive), [activeQuickFilters])

  const resetQuickFilters = useCallback(
    (clearStorage: boolean = true) => {
      setActiveQuickFilters((prev) => prev.map((qf) => ({ ...qf, isActive: false })))
      if (clearStorage && storageEnabled && pageKey) {
        clearQuickFilters(pageKey, currentOrgId)
      }
    },
    [pageKey, storageEnabled, currentOrgId],
  )

  const resetRegularFilters = useCallback(() => {
    setValues({})
  }, [])

  const resetFilters = useCallback(() => {
    userEditedRef.current = true
    const restoredValues = defaultFilterValues ?? {}
    resetQuickFilters()
    if (storageEnabled && pageKey) {
      clearFilters(pageKey, currentOrgId, restoredValues)
    } else {
      setValues(restoredValues)
      emitFilters(restoredValues)
    }
    setOpen(false)
  }, [defaultFilterValues, resetQuickFilters, storageEnabled, pageKey, currentOrgId, emitFilters])

  const clearAllFilters = useCallback(() => {
    userEditedRef.current = true
    resetQuickFilters()
    resetRegularFilters()
    if (storageEnabled && pageKey) {
      saveFilters(pageKey, markClearedDefaults({}, defaultFilterValues), currentOrgId)
    }
    emitFilters({})
  }, [resetQuickFilters, resetRegularFilters, storageEnabled, pageKey, defaultFilterValues, currentOrgId, emitFilters])

  useEffect(() => {
    filterReporter?.registerClearFilters(clearAllFilters)
  }, [filterReporter, clearAllFilters])

  const handleQuickFilterSave = useCallback(
    (quickFilter: TQuickFilter) => {
      if (storageEnabled && pageKey) {
        saveQuickFilters(pageKey, quickFilter, currentOrgId)
      }
      emitQuickFilter(quickFilter)
      resetRegularFilters()
      setOpen(false)
    },
    [emitQuickFilter, pageKey, resetRegularFilters, storageEnabled, currentOrgId],
  )

  const toggleQuickFilter = useCallback(
    (qf: TQuickFilter) => {
      userEditedRef.current = true
      resetRegularFilters()
      setActiveQuickFilters((prev) => prev.map((item) => (item.key === qf.key && item.label === qf.label ? { ...item, isActive: !item.isActive } : { ...item, isActive: false })))

      if (!qf.isActive) {
        handleQuickFilterSave(qf)
      } else {
        resetFilters()
      }
    },
    [handleQuickFilterSave, resetFilters, resetRegularFilters],
  )

  const handleChange = useCallback(
    (key: string, value: TFilterValue) => {
      userEditedRef.current = true
      resetQuickFilters(false)
      setValues((prev) => ({ ...prev, [key]: value }))
    },
    [resetQuickFilters],
  )

  const handleNullStateChange = useCallback(
    (key: string, nullState?: TNullState) => {
      userEditedRef.current = true
      resetQuickFilters(false)
      setValues((prev) => {
        const next: TFilterState = { ...prev }
        if (nullState) {
          next[key] = { nullState }
        } else {
          delete next[key]
        }
        return next
      })
    },
    [resetQuickFilters],
  )

  const applyFilters = useCallback(() => {
    const activeQuickFilter = getActiveQuickFilter()
    if (activeQuickFilter) {
      handleQuickFilterSave(activeQuickFilter)
    } else {
      if (storageEnabled && pageKey) {
        saveFilters(pageKey, markClearedDefaults(values, defaultFilterValues), currentOrgId)
      }
      emitFilters(values)
      resetQuickFilters()
    }
    setOpen(false)
  }, [getActiveQuickFilter, handleQuickFilterSave, pageKey, values, defaultFilterValues, emitFilters, resetQuickFilters, storageEnabled, currentOrgId])

  const activeFilterKeys = filterFields
    .map((field) => field.key)
    .filter((key) => {
      const v = values[key]
      if (v === undefined || v === null || v === '') return false
      if (Array.isArray(v)) return v.length > 0
      return true
    })

  const renderFieldEditor = useCallback(
    (field: FilterField) => {
      const val = values[field.key]

      switch (field.type) {
        case 'text':
          return <Input placeholder={`Enter ${field.label}`} value={(val as string) ?? ''} onChange={(e) => handleChange(field.key, e.target.value)} />
        case 'select': {
          const selected = val as string | undefined
          return (
            <ul role="listbox" className="max-h-40 overflow-y-auto border rounded-lg">
              {field.options?.length ? (
                field.options.map((opt) => (
                  <li
                    key={opt.value}
                    role="option"
                    aria-selected={selected === opt.value}
                    tabIndex={0}
                    className="flex items-center gap-2 px-3 py-1.5 hover:bg-muted cursor-pointer text-sm"
                    onClick={() => handleChange(field.key, opt.value)}
                    onKeyDown={(event) => {
                      if (event.key !== 'Enter' && event.key !== ' ') return
                      event.preventDefault()
                      handleChange(field.key, opt.value)
                    }}
                  >
                    <Checkbox checked={selected === opt.value} className="accent-primary" />
                    <span>{opt.label}</span>
                  </li>
                ))
              ) : (
                <li className="px-3 py-2 text-sm text-muted-foreground">No options available</li>
              )}
            </ul>
          )
        }

        case 'boolean':
          return (
            <div className="flex items-center gap-2">
              <Switch checked={Boolean(val)} onCheckedChange={(checked: boolean) => handleChange(field.key, checked)} />
              <span className="text-sm">{field.label}</span>
            </div>
          )
        case 'date':
          return (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="secondary" className={cn('w-full justify-start text-left font-normal', !val && 'text-muted-foreground')}>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {val instanceof Date ? format(val as Date, 'PPP') : `Pick ${field.label}`}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="p-0">
                <Calendar mode="single" selected={val as Date | undefined} onSelect={(date) => handleChange(field.key, date)} />
              </PopoverContent>
            </Popover>
          )
        case 'dateRange': {
          const range = val as DateRange | undefined
          const hasSelection = Boolean(range?.from || range?.to)
          return (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="secondary" className={cn('w-full justify-start text-left font-normal', !hasSelection && 'text-muted-foreground')}>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {range?.from && range?.to
                    ? `${format(range.from, 'PPP')} - ${format(range.to, 'PPP')}`
                    : range?.from
                      ? `From: ${format(range.from, 'PPP')}`
                      : range?.to
                        ? `To: ${format(range.to, 'PPP')}`
                        : 'Pick date range'}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-auto p-0">
                <div className="flex items-center justify-between gap-4 px-4 pt-4">
                  <p className="text-sm font-medium">Pick a start and end date</p>
                  {hasSelection && (
                    <Button type="button" variant="link" size="sm" onClick={() => handleChange(field.key, undefined)}>
                      Clear
                    </Button>
                  )}
                </div>
                {hasSelection && (
                  <div className="flex flex-wrap gap-2 px-4 pt-2">
                    {range?.from && (
                      <Button
                        type="button"
                        size="sm"
                        variant="tag"
                        className="font-normal"
                        icon={<X size={12} />}
                        aria-label={`Clear start date ${format(range.from, 'PPP')}`}
                        onClick={() => handleChange(field.key, range.to ? { from: undefined, to: range.to } : undefined)}
                      >
                        {`From: ${format(range.from, 'PP')}`}
                      </Button>
                    )}
                    {range?.to && (
                      <Button
                        type="button"
                        size="sm"
                        variant="tag"
                        className="font-normal"
                        icon={<X size={12} />}
                        aria-label={`Clear end date ${format(range.to, 'PPP')}`}
                        onClick={() => handleChange(field.key, range.from ? { from: range.from, to: undefined } : undefined)}
                      >
                        {`To: ${format(range.to, 'PP')}`}
                      </Button>
                    )}
                  </div>
                )}
                <Calendar
                  mode="range"
                  defaultMonth={range?.from ?? range?.to}
                  selected={range}
                  onSelect={(selectedRange) => handleChange(field.key, selectedRange?.from || selectedRange?.to ? selectedRange : undefined)}
                  className="shadow-none bg-transparent"
                />
              </PopoverContent>
            </Popover>
          )
        }

        case 'sliderNumber': {
          const currentValue = typeof val === 'number' ? val : 0
          return (
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{field.min ?? 0}</span>
                <span>{currentValue}</span>
                <span>{field.max ?? 100}</span>
              </div>
              <Slider ariaLabel={field.label} value={currentValue} onChange={(v: number) => handleChange(field.key, v)} />
            </div>
          )
        }
        case 'sliderRange': {
          const rangeMin = field.min ?? 0
          const rangeMax = field.max ?? 100
          const rangeVal = val as { min: number; max: number } | undefined
          const currentMin = rangeVal?.min ?? rangeMin
          const currentMax = rangeVal?.max ?? rangeMax
          return (
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{rangeMin}</span>
                <span>
                  {currentMin} – {currentMax}
                </span>
                <span>{rangeMax}</span>
              </div>
              <Slider
                ariaLabel={field.label}
                range
                min={rangeMin}
                max={rangeMax}
                value={[currentMin, currentMax]}
                onChange={(values: [number, number]) => handleChange(field.key, { min: values[0], max: values[1] })}
              />
            </div>
          )
        }
        case 'multiselect': {
          const selected = Array.isArray(val) ? (val as string[]) : []
          const handleToggle = (value: string) => handleChange(field.key, selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value])
          return (
            <ul role="listbox" aria-multiselectable className="max-h-40 overflow-y-auto border rounded-lg">
              {field.options?.length ? (
                field.options.map((opt) => (
                  <li
                    key={opt.value}
                    role="option"
                    aria-selected={selected.includes(opt.value)}
                    tabIndex={0}
                    className="flex items-center gap-2 px-3 py-1.5 hover:bg-muted cursor-pointer text-sm"
                    onClick={() => handleToggle(opt.value)}
                    onKeyDown={(event) => {
                      if (event.key !== 'Enter' && event.key !== ' ') return
                      event.preventDefault()
                      handleToggle(opt.value)
                    }}
                  >
                    <Checkbox aria-label={opt.label} checked={selected.includes(opt.value)} className="accent-primary" />
                    <span>{opt.label}</span>
                  </li>
                ))
              ) : (
                <li className="px-3 py-2 text-sm text-muted-foreground">No options available</li>
              )}
            </ul>
          )
        }
        case 'dropdownUserSearch':
          return <DropdownSearchField field={field} value={values[field.key] as string | undefined} onChange={(val) => handleChange(field.key, val)} />

        case 'radio':
          return (
            <div role="radiogroup" aria-label={field.label} className="flex flex-col gap-1">
              {[ANY_RADIO_OPTION, ...(field.radioOptions ?? [])].map((opt) => (
                <button
                  key={String(opt.value)}
                  type="button"
                  role="radio"
                  aria-checked={val === opt.value}
                  className={cn('flex items-center gap-2 rounded-md cursor-pointer text-sm transition-colors bg-transparent text-left')}
                  onClick={() => handleChange(field.key, opt.value)}
                >
                  <div className="relative flex h-4 w-4 items-center justify-center rounded-full border border-primary">{val === opt.value && <div className="h-2 w-2 rounded-full bg-primary" />}</div>
                  {opt.label}
                </button>
              ))}
            </div>
          )

        case 'dropdownSearchMultiselect': {
          const selected = Array.isArray(values[field.key]) ? (values[field.key] as string[]) : []
          return <DropdownSearchMultiselect field={field} value={selected} onChange={(val) => handleChange(field.key, val)} />
        }

        case 'dropdownSearchSingleSelect': {
          return <DropdownSearchField field={field} value={values[field.key] as string | undefined} onChange={(val) => handleChange(field.key, val)} />
        }

        default:
          return null
      }
    },
    [values, handleChange],
  )

  const renderField = (field: FilterField) => {
    if (!field.nullableKey) return renderFieldEditor(field)

    const val = values[field.key]
    const activeNullState = isNullFilterValue(val) ? val.nullState : undefined

    return (
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          {NULL_FILTER_OPTIONS.map((option) => (
            <Button
              key={option.label}
              size="sm"
              variant="tag"
              aria-pressed={activeNullState === option.value}
              className={cn('font-normal', activeNullState === option.value && 'is-active')}
              onClick={() => handleNullStateChange(field.key, option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
        {!activeNullState && renderFieldEditor(field)}
      </div>
    )
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button icon={<Filter size={16} />} iconPosition="left" variant="secondary" size="md" className="size-fit py-1.5 px-2">
          Filter
          {activeFilterCount > 0 && (
            <span className="ml-1 inline-flex items-center justify-center w-5 h-5 text-xs font-medium border border-primary rounded-md text-primary bg-primary-muted">{activeFilterCount}</span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-[540px] max-h-[400px] flex flex-col overflow-hidden" align="end">
        <div className="overflow-y-auto p-0 flex-1">
          {activeQuickFilters.length > 0 && (
            <>
              <p className="text-base p-4 pb-0">Quick Filters</p>
              <div className="flex flex-wrap gap-2 p-4 pb-0">
                {activeQuickFilters.map((qf) => (
                  <Button key={`${qf.key}-${qf.label}`} size="sm" className={`${qf.isActive ? 'is-active' : ''}`} variant="tag" onClick={() => toggleQuickFilter(qf)}>
                    {qf.label}
                  </Button>
                ))}
              </div>
              <Hr className="mt-2" />
            </>
          )}

          <p className="text-muted-foreground text-xs p-4 pt-2 pb-0">FILTER BY</p>
          <Accordion type="multiple" defaultValue={activeFilterKeys} className="p-4 pt-2 pb-0">
            {filterFields.map((field) => (
              <AccordionItem key={field.key} value={field.key}>
                <AccordionTrigger asChild>
                  <button className="group flex items-center py-2 text-left gap-3 w-full bg-unset">
                    <div className="flex items-center gap-2">
                      <field.icon size={16} className="text-muted-foreground shrink-0" />
                      <span className="text-sm">{field.label}</span>
                    </div>
                    <ChevronDown size={14} className="ml-auto transform -rotate-90 transition-transform group-data-[state=open]:rotate-0 text-muted-foreground" />
                  </button>
                </AccordionTrigger>
                <AccordionContent className="pt-2 ml-5">{renderField(field)}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
        <Hr />

        <div className="flex justify-between p-4">
          <Button onClick={resetFilters} variant="secondary">
            Reset filters
          </Button>
          <Button variant="primary" onClick={applyFilters}>
            View Results
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export const TableFilter = React.memo(TableFilterComponent)
