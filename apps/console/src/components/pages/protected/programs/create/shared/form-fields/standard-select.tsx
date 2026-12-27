import { SearchableSingleSelect } from '@/components/shared/searchableSingleSelect/searchable-single-select'
import { useGetStandards } from '@/lib/graphql-hooks/standard'
import { type Standard } from '@repo/codegen/src/schema'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { FormControl, FormField, FormItem } from '@theopenlane/ui/form'
import { useFormContext, useWatch, useController } from 'react-hook-form'
import { useCallback, useEffect, useMemo } from 'react'
import { findCustomTypeEnumOption, useGetCustomTypeEnums } from '@/lib/graphql-hooks/custom-type-enum'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { objectToSnakeCase } from '@/utils/strings'
import { PROGRAM_KIND } from '../program-kind'

type StandardSelectProps = {
  defaultFramework?: string
}

const getStandardLabel = (standard: Pick<Standard, 'shortName' | 'version'>) => `${standard.shortName}${standard.version ? ` (${standard.version})` : ''}`

const normalizeFramework = (value?: string | null) => value?.trim().toLowerCase()

const StandardSelect = ({ defaultFramework }: StandardSelectProps) => {
  const { control, setValue, trigger, register, resetField } = useFormContext()
  const programKindName = useWatch({ control, name: 'programKindName' })
  const { field } = useController({ name: 'framework', control })

  const { data } = useGetStandards({})
  const frameworks = useMemo(() => getNodes(data?.standards), [data])

  const options = useMemo(
    () =>
      frameworks.map((f) => ({
        label: getStandardLabel(f),
        value: f.shortName ?? '',
      })),
    [frameworks],
  )

  const { enumOptions } = useGetCustomTypeEnums({
    where: {
      objectType: objectToSnakeCase(ObjectTypes.PROGRAM),
      field: 'kind',
    },
  })

  const frameworkDerivedValues = useCallback(
    (value: string) => {
      const currentYear = new Date().getFullYear()
      const selectedLabel = findCustomTypeEnumOption(enumOptions, programKindName)?.label
      return {
        name: programKindName === PROGRAM_KIND.GAP_ANALYSIS ? `${selectedLabel} - ${value} - ${currentYear}` : `${value} - ${currentYear}`,
        standardID: frameworks.find((f) => f.shortName === value)?.id ?? '',
      }
    },
    [enumOptions, frameworks, programKindName],
  )

  const setSelectedFramework = useCallback(
    (value: string) => {
      const { name, standardID } = frameworkDerivedValues(value)
      field.onChange(value)
      setValue('name', name, { shouldValidate: true })
      setValue('standardID', standardID)
      trigger(['name', 'framework'])
    },
    [field, frameworkDerivedValues, setValue, trigger],
  )

  const seedFramework = useCallback(
    (value: string) => {
      const { name, standardID } = frameworkDerivedValues(value)
      register('name')
      register('standardID')
      resetField('framework', { defaultValue: value })
      resetField('name', { defaultValue: name })
      resetField('standardID', { defaultValue: standardID })
      trigger(['name', 'framework'])
    },
    [frameworkDerivedValues, register, resetField, trigger],
  )

  const getFramework = useCallback(
    (value: string) => {
      const normalizedValue = normalizeFramework(value)

      return frameworks.find((framework) => {
        const shortName = normalizeFramework(framework.shortName)
        const label = normalizeFramework(getStandardLabel(framework))

        return shortName === normalizedValue || label === normalizedValue || Boolean(normalizedValue && label?.startsWith(normalizedValue))
      })
    },
    [frameworks],
  )

  useEffect(() => {
    if (!defaultFramework || field.value || frameworks.length === 0) {
      return
    }

    const selected = getFramework(defaultFramework)

    if (selected?.shortName) {
      seedFramework(selected.shortName)
    }
  }, [defaultFramework, field.value, getFramework, frameworks.length, seedFramework])

  return (
    <FormField
      control={control}
      name="framework"
      render={() => (
        <FormItem>
          <FormControl>
            <SearchableSingleSelect
              className="w-full"
              value={field.value ?? ''}
              options={options}
              placeholder="Select a framework"
              onChange={(value) => {
                setSelectedFramework(value)
              }}
            />
          </FormControl>
        </FormItem>
      )}
    />
  )
}

export default StandardSelect
