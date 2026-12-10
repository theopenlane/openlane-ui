import { useEffect, useMemo, useState } from 'react'
import { useSlaDefinitionsWithFilter } from '@/lib/graphql-hooks/sla-definition'
import { buildSlaDaysByLevel, buildDueSoonCondition, buildPastDueCondition, type SlaDaysByLevel, type TSlaSourceDateField } from '@/lib/sla'
import { type TQuickFilter } from '@/components/shared/table-filter/table-filter-helper'
import { buildPastDueVulnerabilityFilter } from '@/utils/vulnerability-due-date'

const MS_PER_HOUR = 60 * 60 * 1000 // 1hr

const currentHourMs = () => Math.floor(Date.now() / MS_PER_HOUR) * MS_PER_HOUR

export const useSlaDaysByLevel = (): SlaDaysByLevel => {
  const { slaDefinitionsNodes } = useSlaDefinitionsWithFilter({})
  return useMemo(() => buildSlaDaysByLevel(slaDefinitionsNodes), [slaDefinitionsNodes])
}

export const useSlaQuickFilters = (sourceDateField?: TSlaSourceDateField): TQuickFilter[] => {
  const slaDaysByLevel = useSlaDaysByLevel()
  return useMemo(() => {
    if (Object.keys(slaDaysByLevel).length === 0) return []
    return [
      { label: 'Past Due', key: 'pastDue', type: 'custom', getCondition: () => buildPastDueCondition(slaDaysByLevel, sourceDateField), isActive: false },
      { label: 'Due Soon', key: 'dueSoon', type: 'custom', getCondition: () => buildDueSoonCondition(slaDaysByLevel, sourceDateField), isActive: false },
    ]
  }, [slaDaysByLevel, sourceDateField])
}

export const usePastDueVulnerabilityFilter = () => {
  const { slaDefinitionsNodes, isSuccess: slaLoaded } = useSlaDefinitionsWithFilter({})
  const [anchorMs, setAnchorMs] = useState(currentHourMs)

  useEffect(() => {
    const id = setInterval(() => setAnchorMs(currentHourMs()), MS_PER_HOUR) // 1hr
    return () => clearInterval(id)
  }, [])

  const pastDueFilter = useMemo(() => buildPastDueVulnerabilityFilter(slaDefinitionsNodes, new Date(anchorMs)), [slaDefinitionsNodes, anchorMs])

  return { pastDueFilter, slaDefinitionsNodes, slaLoaded }
}
