import { activatable } from '@theopenlane/ui/lib/a11y'
import React, { useId, useEffect, useMemo, useState } from 'react'
import { useOrganization } from '@/hooks/useOrganization'
import { useControlGroupKeys } from '@/lib/graphql-hooks/control'
import { useStandardsSelect } from '@/lib/graphql-hooks/standard'
import { ControlGroupByField, type ControlWhereInput } from '@repo/codegen/src/schema'
import { Input } from '@theopenlane/ui/input'
import { useDebounce } from '@uidotdev/usehooks'
import { type Option } from '@theopenlane/ui/multiple-selector'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { Checkbox } from '@theopenlane/ui/checkbox'
import { type MapControl } from '@/types'
import { organizationStandardsWhere } from '@/constants/standards'

interface Props {
  onFilterChange: (where: ControlWhereInput) => void
  enableSubcontrols: boolean
  setEnableSubcontrols: (arg: boolean) => void
  oppositeControls: MapControl[]
}

const MapControlsFormFilters: React.FC<Props> = ({ onFilterChange, enableSubcontrols, setEnableSubcontrols, oppositeControls }) => {
  const { currentOrgId } = useOrganization()
  const frameworkId = useId()
  const categoryId = useId()
  const keywordId = useId()
  const subcontrolsId = useId()

  const [referenceFramework, setReferenceFramework] = useState<string>('')
  const [keyword, setKeyword] = useState<string>('')
  const debouncedKeyword = useDebounce(keyword, 300)

  const [categoryOpts, setCategoryOpts] = useState<Option[]>([])
  const selectedCategoryValues = useMemo(() => categoryOpts.map((o) => o.value), [categoryOpts])

  const { keys: categories } = useControlGroupKeys({ field: ControlGroupByField.CATEGORY })

  const { standardOptions } = useStandardsSelect({
    where: organizationStandardsWhere(currentOrgId),
    enabled: Boolean(currentOrgId),
  })

  const excludedFrameworks = useMemo(() => {
    return new Set(oppositeControls.map((c) => c.referenceFramework).filter((f): f is string => Boolean(f) && f !== 'CUSTOM'))
  }, [oppositeControls])

  const filteredStandardOptions = useMemo(() => {
    return standardOptions.filter((opt) => !excludedFrameworks.has(opt.label))
  }, [standardOptions, excludedFrameworks])

  useEffect(() => {
    const where: ControlWhereInput = {}

    const excludedFrameworks = Array.from(new Set(oppositeControls.map((c) => c.referenceFramework).filter(Boolean))) as string[]

    if (referenceFramework && referenceFramework !== 'CUSTOM') {
      where.referenceFramework = referenceFramework
    } else if (referenceFramework === 'CUSTOM') {
      where.referenceFrameworkIsNil = true
    }

    const orClauses: ControlWhereInput[] = []

    for (const cat of selectedCategoryValues) {
      orClauses.push({ categoryContainsFold: cat })
    }

    if (debouncedKeyword) {
      orClauses.push({ categoryContainsFold: debouncedKeyword })
      orClauses.push({ subcategoryContainsFold: debouncedKeyword })
      orClauses.push({ refCodeContainsFold: debouncedKeyword })
    }

    if (orClauses.length) {
      if (!referenceFramework && excludedFrameworks.length > 0) {
        where.and = [
          {
            or: [{ referenceFrameworkIsNil: true }, { referenceFrameworkNotIn: excludedFrameworks }],
          },
          {
            or: orClauses,
          },
        ]
      } else {
        where.or = orClauses
      }
    }

    onFilterChange(where)
  }, [referenceFramework, debouncedKeyword, onFilterChange, selectedCategoryValues, oppositeControls])

  return (
    <div className="grid grid-cols-[150px_1fr] gap-x-4 gap-y-2 items-center mb-4">
      <label className="text-sm font-medium" htmlFor={frameworkId}>
        Framework
      </label>
      <Select onValueChange={setReferenceFramework} value={referenceFramework}>
        <SelectTrigger id={frameworkId} className="w-full">
          <SelectValue placeholder="Select Framework" />
        </SelectTrigger>
        <SelectContent>
          {filteredStandardOptions.map((opt) => (
            <SelectItem key={opt.value} value={opt.label}>
              {opt.label}
            </SelectItem>
          ))}
          <SelectItem value="CUSTOM">CUSTOM</SelectItem>
        </SelectContent>
      </Select>

      <label className="text-sm font-medium" htmlFor={categoryId}>
        Category
      </label>
      <Select
        value={selectedCategoryValues[0] || ''}
        onValueChange={(value) => {
          if (!value) return
          setCategoryOpts([{ value, label: value }])
        }}
      >
        <SelectTrigger id={categoryId} className="w-full">
          <SelectValue placeholder="Select a category..." />
        </SelectTrigger>
        <SelectContent>
          {categories.map((cat) => (
            <SelectItem key={cat} value={cat.toLowerCase()}>
              {cat}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <label className="text-sm font-medium" htmlFor={keywordId}>
        Keyword
      </label>
      <Input id={keywordId} value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Search by keyword" />

      <label className="text-sm font-medium" htmlFor={subcontrolsId}>
        Include Subcontrols
      </label>
      <Checkbox id={subcontrolsId} checked={enableSubcontrols} onCheckedChange={setEnableSubcontrols} />
      {(referenceFramework || categoryOpts.length > 0 || keyword) && (
        <div className="col-span-2 flex justify-end">
          <p
            {...activatable(() => {
              setReferenceFramework('')
              setCategoryOpts([])
              setKeyword('')
              onFilterChange({})
              setEnableSubcontrols(false)
            })}
            className="text-hyperlink cursor-pointer self-start"
          >
            Clear
          </p>
        </div>
      )}
    </div>
  )
}

export default MapControlsFormFilters
