import { enumToOptions } from '@/components/shared/enum-mapper/common-enum'
import { FilterIcons, RiskImpactOptions, RiskLikelihoodOptions } from '@/components/shared/enum-mapper/risk-enum'
import { defineFilterFields } from '@/types'
import { RiskOrderField, RiskRiskStatus, type RiskWhereInput } from '@repo/codegen/src/schema.ts'
import { getProgramFilterFields } from '@/components/shared/table-filter/program-filter-field'
import { FilterIcons as SharedFilterIcons } from '@/components/shared/enum-mapper/filter-icons'
import { identityFilterKey } from '@/components/shared/table-filter/where-generator'

const LINKED_CONTROL_REF_CODE_KEY = 'linkedControlRefCode'

export const getRisksFilterFields = (
  programOptions: { value: string; label: string }[],
  riskKindOptions: { value: string; label: string }[],
  riskCategoryOptions: { value: string; label: string }[],
  tagOptions: { value: string; label: string }[],
  hasProgramAccess: boolean,
) =>
  defineFilterFields<RiskWhereInput, typeof LINKED_CONTROL_REF_CODE_KEY>()([
    {
      key: 'riskCategoryNameIn',
      label: 'Category',
      type: 'multiselect',
      icon: FilterIcons.Category,
      options: riskCategoryOptions,
    },

    {
      key: 'impactIn',
      label: 'Impact',
      type: 'multiselect',
      options: RiskImpactOptions,
      icon: FilterIcons.Impact,
    },

    {
      key: 'likelihoodIn',
      label: 'Likelihood',
      type: 'multiselect',
      options: RiskLikelihoodOptions,
      icon: FilterIcons.Likelihood,
    },

    {
      key: 'riskKindNameIn',
      label: 'Risk Type',
      type: 'multiselect',
      icon: FilterIcons.RiskType,
      options: riskKindOptions,
    },

    { key: 'score', label: 'Score', type: 'sliderRange', icon: FilterIcons.Score, min: 0, max: 20 },
    { key: 'residualScore', label: 'Residual Score', type: 'sliderRange', icon: FilterIcons.Score, min: 0, max: 20 },

    {
      key: 'statusIn',
      label: 'Status',
      type: 'multiselect',
      options: enumToOptions(RiskRiskStatus),
      icon: FilterIcons.Status,
    },

    {
      key: LINKED_CONTROL_REF_CODE_KEY,
      label: 'Control Ref Code',
      type: 'text',
      icon: SharedFilterIcons.RefCode,
    },

    ...getProgramFilterFields(programOptions, hasProgramAccess),
    {
      key: 'tagsHas',
      label: 'Tags',
      type: 'dropdownSearchSingleSelect',
      icon: FilterIcons.Status,
      options: tagOptions,
    },
  ])

const linkedControlRefCodeWhere = (refCode: string) =>
  ({
    or: [{ hasControlsWith: [{ refCodeContainsFold: refCode }] }, { hasSubcontrolsWith: [{ refCodeContainsFold: refCode }] }],
  }) satisfies RiskWhereInput

export const mapRiskFilterKey = (key: string, value: unknown): RiskWhereInput => {
  if (key !== LINKED_CONTROL_REF_CODE_KEY) return identityFilterKey<RiskWhereInput>(key, value)
  const refCode = typeof value === 'string' ? value.trim() : ''
  return refCode ? linkedControlRefCodeWhere(refCode) : {}
}

export const RISKS_SORT_FIELDS = [
  {
    key: RiskOrderField.name,
    label: 'Name',
  },
  {
    key: RiskOrderField.score,
    label: 'Score',
  },
  {
    key: RiskOrderField.residual_score,
    label: 'Residual Score',
  },
  {
    key: RiskOrderField.STATUS,
    label: 'Status',
  },
  { key: 'created_at', label: 'Created At' },
  { key: 'updated_at', label: 'Updated At' },
]
