import { defineFilterFields } from '@/types'
import { type ControlControlStatus, type ControlListFieldsFragment, ControlOrderField, type Entity, type Group, type ControlWhereInput } from '@repo/codegen/src/schema.ts'
import { type AuthorToken, type AuthorUser } from '@/lib/authors'
import { type ColumnDef, type Row } from '@theopenlane/ui/table-types'
import SubcontrolCell from './subcontrol-cell'
import { Avatar } from '@/components/shared/avatar/avatar'
import { formatDate, formatTimeSince } from '@/utils/date'
import { ControlIconMapper16, ControlStatusTooltips, ControlStatusFilterOptions } from '@/components/shared/enum-mapper/control-enum'
import { FilterIcons } from '@/components/shared/enum-mapper/filter-icons'
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@theopenlane/ui/tooltip'
import StandardChip from '../../standards/shared/standard-chip'
import { Badge } from '@theopenlane/ui/badge'
import { TruncatedCell } from '@theopenlane/ui/data-table'
import { Checkbox } from '@theopenlane/ui/checkbox'
import OwnerCell from './owner-cell'
import DelegateCell from './delegate-cell'
import { FileQuestion, LinkIcon } from 'lucide-react'
import Link from 'next/link'
import { LinkedPoliciesCell } from './linked-policies-cell'
import { LinkedProceduresCell } from './linked-procedures-cell'
import AssociatedObjectsCell from './associated-objects-cell'
import { CONTROL_ASSOCIATED_OBJECTS_EXPORT_FIELDS } from './control-export-fields'
import { CustomTypeEnumValue } from '@/components/shared/custom-type-enum-chip/custom-type-enum-chip'
import { AuthorCell } from '@/components/shared/user-display/author-cell'
import { type CustomTypeEnumOption } from '@/lib/graphql-hooks/custom-type-enum'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { getProgramFilterFields } from '@/components/shared/table-filter/program-filter-field'
import { buildCustomStandardFilterWhere, CUSTOM_STANDARD_FILTER_OPTION, isCustomStandardFilter } from '@/components/shared/table-filter/custom-standard-filter'

type TFilterOption = { value: string; label: string }

type TControlsFilterFieldOptions = {
  standardOptions: TFilterOption[]
  groups: TFilterOption[]
  programOptions: TFilterOption[]
  typeOptions: TFilterOption[]
  originOptions: TFilterOption[]
  tagOptions: TFilterOption[]
  hasProgramAccess: boolean
}

export const getControlsFilterFields = ({ standardOptions, groups, programOptions, typeOptions, originOptions, tagOptions, hasProgramAccess }: TControlsFilterFieldOptions) =>
  defineFilterFields<ControlWhereInput>()([
    { key: 'refCodeContainsFold', label: 'RefCode', type: 'text', icon: FilterIcons.RefCode },
    { key: 'categoryContainsFold', label: 'Category', type: 'text', icon: FilterIcons.Category },
    { key: 'subcategoryContainsFold', label: 'Subcategory', type: 'text', icon: FilterIcons.Subcategory },
    {
      key: 'statusIn',
      label: 'Status',
      type: 'multiselect',
      options: ControlStatusFilterOptions,
      icon: FilterIcons.Status,
    },
    {
      key: 'standardIDIn',
      label: 'Standard',
      type: 'multiselect',
      options: [...standardOptions, CUSTOM_STANDARD_FILTER_OPTION],
      icon: FileQuestion,
    },
    {
      key: 'controlOwnerIDIn',
      label: 'Owner',
      type: 'multiselect',
      options: groups.map((group) => ({
        value: group.value,
        label: group.label,
      })),
      icon: FilterIcons.Owners,
    },
    ...getProgramFilterFields(programOptions, hasProgramAccess),
    {
      key: 'controlKindNameIn',
      label: 'Control Type',
      type: 'multiselect',
      options: typeOptions,
      icon: FilterIcons.Type,
    },
    {
      key: 'hasInternalPolicies',
      label: 'Linked Policies',
      type: 'radio',
      icon: FilterIcons.LinkedPolicies,
      radioOptions: [
        { value: true, label: 'Has linked policies' },
        { value: false, label: 'No linked policies' },
      ],
    },
    {
      key: 'hasComments',
      label: 'Has Comments',
      type: 'radio',
      icon: FilterIcons.Comments,
      radioOptions: [
        { value: true, label: 'Has comments' },
        { value: false, label: 'No comments' },
      ],
    },
    {
      key: 'tagsHas',
      label: 'Tags',
      type: 'dropdownSearchSingleSelect',
      icon: FilterIcons.Tag,
      options: tagOptions,
    },
    {
      key: 'controlOriginNameIn',
      label: 'Origin',
      type: 'multiselect',
      options: originOptions,
      icon: FilterIcons.Source,
    },
  ])

export const CONTROLS_SORT_FIELDS = [
  { key: 'created_at', label: 'Created At' },
  { key: 'updated_at', label: 'Updated At' },
  { key: 'STATUS', label: 'Status' },
  { key: 'SOURCE', label: 'Source' },
  { key: 'CONTROL_TYPE', label: 'Control Type' },
  { key: 'category', label: 'Category' },
  { key: 'subcategory', label: 'Subcategory' },
  { key: 'CONTROL_OWNER_name', label: 'Owner' },
  { key: 'DELEGATE_name', label: 'Delegate' },
  { key: 'ref_code', label: 'Ref' },
]

export type ControlIncludeVar =
  | 'includeDescription'
  | 'includeStatus'
  | 'includeCategory'
  | 'includeSubcategory'
  | 'includeReferenceID'
  | 'includeAuditorReferenceID'
  | 'includeSource'
  | 'includeControlOriginName'
  | 'includeControlKindName'
  | 'includeTitle'
  | 'includeCreatedAt'
  | 'includeCreatedBy'
  | 'includeUpdatedAt'
  | 'includeUpdatedBy'
  | 'includeControlOwner'
  | 'includeSubcontrols'
  | 'includeDelegate'
  | 'includeResponsibleParty'
  | 'includeControlImplementations'
  | 'includeComments'
  | 'includeControlObjectives'
  | 'includeTasks'
  | 'includeInternalPolicies'
  | 'includeProcedures'
  | 'includePrograms'
  | 'includeRisks'

type Params = {
  convertToReadOnly: (value: string, depth: number) => React.ReactNode
  userMap: Record<string, AuthorUser>
  tokenMap?: Record<string, AuthorToken>
  selectedControls: { id: string; refCode: string }[]
  setSelectedControls: React.Dispatch<React.SetStateAction<{ id: string; refCode: string }[]>>
  enumOptions: CustomTypeEnumOption[]
  originOptions: CustomTypeEnumOption[]
}

export const getControlColumns = ({ convertToReadOnly, userMap, tokenMap, selectedControls, setSelectedControls, enumOptions, originOptions }: Params): ColumnDef<ControlListFieldsFragment>[] => {
  const toggleSelection = (control: { id: string; refCode: string }) => {
    setSelectedControls((prev) => {
      const exists = prev.some((c) => c.id === control.id)
      return exists ? prev.filter((c) => c.id !== control.id) : [...prev, control]
    })
  }
  return [
    {
      id: 'select',
      header: ({ table }) => {
        const currentPageControls = table.getRowModel().rows.map((row) => row.original)
        const allSelected = currentPageControls.every((control) => selectedControls.some((sc) => sc.id === control.id))

        return (
          <div role="presentation" onClick={(e) => e.stopPropagation()}>
            <Checkbox
              checked={allSelected}
              onCheckedChange={(checked: boolean) => {
                const newSelections = checked
                  ? [...selectedControls.filter((sc) => !currentPageControls.some((c) => c.id === sc.id)), ...currentPageControls.map((c) => ({ id: c.id, refCode: c.refCode }))]
                  : selectedControls.filter((sc) => !currentPageControls.some((c) => c.id === sc.id))

                setSelectedControls(newSelections)
              }}
            />
          </div>
        )
      },
      cell: ({ row }: { row: Row<ControlListFieldsFragment> }) => {
        const { id, refCode } = row.original
        const isChecked = selectedControls.some((c) => c.id === id)

        return (
          <div role="presentation" onClick={(e) => e.stopPropagation()}>
            <Checkbox checked={isChecked} onCheckedChange={() => toggleSelection({ id, refCode })} />
          </div>
        )
      },
      maxSize: 50,
      size: 50,
    },
    {
      accessorKey: 'id',
      header: 'ID',
      size: 270,
      minSize: 270,
      maxSize: 270,
      cell: ({ row }) => <div className="text-muted-foreground">{row.original.id}</div>,
    },
    {
      header: 'Name',
      accessorKey: 'refCode',
      cell: ({ row }) => <div className="font-bold">{row.getValue('refCode')}</div>,
      size: 90,
    },
    {
      header: 'Title',
      accessorKey: 'title',
      meta: {
        gqlInclude: ['includeTitle'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => <div className="font-bold">{row.getValue('title')}</div>,
      size: 90,
      minSize: 90,
    },
    {
      header: 'Description',
      accessorKey: 'description',
      meta: {
        gqlInclude: ['includeDescription', 'includeCategory', 'includeSubcategory'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => {
        const referenceFramework = row.original.referenceFramework
        const description = convertToReadOnly(row.getValue('description') as string, 0)

        return (
          <div>
            <TruncatedCell portal lineClamp={3} tooltipContent={description}>
              {description}
            </TruncatedCell>
            <div className="mt-2 border-t border-dotted pt-2 flex flex-wrap gap-2">
              <StandardChip referenceFramework={referenceFramework ?? ''} />
              {row.original.category && <Badge variant={'outline'}>{row.original.category}</Badge>}
              {row.original.subcategory && <Badge variant={'outline'}>{row.original.subcategory}</Badge>}
            </div>
          </div>
        )
      },
      size: 500,
    },
    {
      header: 'Status',
      accessorKey: 'status',
      size: 170,
      minSize: 170,
      meta: {
        gqlInclude: ['includeStatus'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => {
        const value: ControlControlStatus = row.getValue('status')
        const label = getEnumLabel(value) ?? value
        return (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center space-x-2 cursor-help">
                  {ControlIconMapper16[value]}
                  <p className="truncate">{label}</p>
                </div>
              </TooltipTrigger>
              <TooltipContent>{ControlStatusTooltips[value]}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )
      },
    },
    {
      header: 'Category',
      accessorKey: 'category',
      size: 120,
      meta: {
        gqlInclude: ['includeCategory'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => <div>{row.getValue('category') || '-'}</div>,
    },
    {
      header: 'Subcategory',
      accessorKey: 'subcategory',
      size: 120,
      meta: {
        gqlInclude: ['includeSubcategory'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => <div>{row.getValue('subcategory') || '-'}</div>,
    },
    {
      header: 'Owner',
      accessorKey: ControlOrderField.CONTROL_OWNER_name,
      meta: {
        exportPrefix: 'controlOwner.name',
        gqlInclude: ['includeControlOwner'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => {
        const owner = row.original.controlOwner
        const controlId = row.original.id
        return <OwnerCell owner={owner as Group | null} controlId={controlId} />
      },
      size: 120,
    },
    {
      header: 'Reference ID',
      accessorKey: 'referenceID',
      size: 120,
      meta: {
        gqlInclude: ['includeReferenceID'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => <div>{row.getValue('referenceID') || '-'}</div>,
    },
    {
      header: 'Auditor Reference ID',
      accessorKey: 'auditorReferenceID',
      size: 120,
      meta: {
        gqlInclude: ['includeAuditorReferenceID'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => <div>{row.getValue('auditorReferenceID') || '-'}</div>,
    },
    {
      header: 'Source',
      accessorKey: 'source',
      size: 120,
      meta: {
        gqlInclude: ['includeSource'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => <div>{row.getValue('source') || '-'}</div>,
    },
    {
      header: 'Origin',
      accessorKey: 'controlOriginName',
      size: 120,
      meta: {
        gqlInclude: ['includeControlOriginName'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => (
        <div>
          <CustomTypeEnumValue value={row.original.controlOriginName ?? ''} options={originOptions} placeholder="-" />
        </div>
      ),
    },
    {
      header: 'Control Type',
      accessorKey: 'controlKindName',
      size: 120,
      meta: {
        gqlInclude: ['includeControlKindName'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => (
        <div>
          <CustomTypeEnumValue value={row.getValue('controlKindName') || ''} options={enumOptions} placeholder="-" />
        </div>
      ),
    },
    {
      header: 'Reference Framework',
      accessorKey: 'referenceFramework',
      size: 120,
      cell: ({ row }) => <div>{row.getValue('referenceFramework') || '-'}</div>,
    },
    {
      header: 'Subcontrols',
      accessorKey: 'subcontrol',
      meta: {
        exportPrefix: 'subcontrols.refCode',
        gqlInclude: ['includeSubcontrols'] satisfies ControlIncludeVar[],
      },
      size: 200,
      cell: SubcontrolCell,
    },
    {
      header: 'Delegate',
      accessorKey: ControlOrderField.DELEGATE_name,
      meta: {
        exportPrefix: 'delegate.name',
        gqlInclude: ['includeDelegate'] satisfies ControlIncludeVar[],
      },
      size: 120,
      cell: ({ row }) => {
        const delegate = row.original.delegate
        const controlId = row.original.id
        return <DelegateCell delegate={delegate as Group | null} controlId={controlId} />
      },
    },
    {
      header: 'Responsible Party',
      accessorKey: 'responsibleParty',
      meta: {
        exportPrefix: 'responsibleParty.displayName',
        gqlInclude: ['includeResponsibleParty'] satisfies ControlIncludeVar[],
      },
      size: 200,
      cell: ({ row }) => {
        const responsibleParty = row.original.responsibleParty
        if (!responsibleParty) return <div>-</div>
        return (
          <div className="flex items-center gap-2">
            <Avatar entity={responsibleParty as Entity} />
            {responsibleParty.displayName || responsibleParty.name || '-'}
          </div>
        )
      },
    },
    {
      header: 'Created by',
      accessorKey: 'createdBy',
      size: 200,
      meta: {
        gqlInclude: ['includeCreatedBy'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => <AuthorCell id={row.original.createdBy} userMap={userMap} tokenMap={tokenMap} />,
    },
    {
      header: 'Created At',
      accessorKey: 'createdAt',
      size: 150,
      meta: {
        gqlInclude: ['includeCreatedAt'] satisfies ControlIncludeVar[],
      },
      cell: ({ cell }) => <span className="whitespace-nowrap">{formatDate(cell.getValue() as string)}</span>,
    },
    {
      header: 'Updated By',
      accessorKey: 'updatedBy',
      size: 200,
      meta: {
        gqlInclude: ['includeUpdatedBy'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => <AuthorCell id={row.original.updatedBy} userMap={userMap} tokenMap={tokenMap} />,
    },
    {
      header: 'Last Updated',
      accessorKey: 'updatedAt',
      size: 100,
      meta: {
        gqlInclude: ['includeUpdatedAt'] satisfies ControlIncludeVar[],
      },
      cell: ({ cell }) => <span className="whitespace-nowrap">{formatTimeSince(cell.getValue() as string)}</span>,
    },
    {
      header: 'Desired Outcome',
      accessorKey: 'desiredOutcome',
      size: 220,
      meta: {
        exportPrefix: 'controlObjectives.desiredOutcome',
        gqlInclude: ['includeControlObjectives'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => {
        const desiredOutcome = row.original.controlObjectives?.edges?.[0]?.node?.desiredOutcome ?? '-'
        return (
          <div className="flex items-center gap-2">
            <span>{convertToReadOnly(desiredOutcome as string, 0)}</span>
          </div>
        )
      },
    },
    {
      header: 'Implementation Details',
      accessorKey: 'controlImplementationsDetails',
      size: 220,
      meta: {
        exportPrefix: 'controlImplementations.details',
        gqlInclude: ['includeControlImplementations'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => {
        const controlImplementationsDetails = row.original.controlImplementations?.edges?.[0]?.node?.details ?? '-'
        return (
          <div className="flex items-center gap-2">
            <span>{convertToReadOnly(controlImplementationsDetails as string, 0)}</span>
          </div>
        )
      },
    },
    {
      header: 'Associated Objects',
      accessorKey: 'associatedObjects',
      size: 180,
      minSize: 180,
      meta: {
        exportFields: CONTROL_ASSOCIATED_OBJECTS_EXPORT_FIELDS,
        gqlInclude: ['includeTasks', 'includeInternalPolicies', 'includeProcedures', 'includePrograms', 'includeRisks'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => <AssociatedObjectsCell control={row.original} />,
    },
    {
      header: 'Comments',
      accessorKey: 'comments',
      size: 130,
      minSize: 120,
      meta: {
        exportPrefix: 'comments.text',
        gqlInclude: ['includeComments'] satisfies ControlIncludeVar[],
      },
      cell: ({ row }) => {
        return (
          <Link onClick={(e) => e.stopPropagation()} href={`/controls/${row.original.id}?showComments=true&tab=activity`} className="flex items-center gap-2">
            <Badge>
              {row.original.comments?.totalCount ?? 0} Comments <LinkIcon size={12} className="ml-1 inline-block" />
            </Badge>
          </Link>
        )
      },
    },
    {
      header: 'Linked Policies',
      accessorKey: 'linkedPolicies',
      meta: {
        exportPrefix: 'internalPolicies.name',
        gqlInclude: ['includeInternalPolicies'] satisfies ControlIncludeVar[],
      },
      size: 220,
      cell: LinkedPoliciesCell,
    },
    {
      header: 'Linked Procedures',
      accessorKey: 'linkedProcedures',
      meta: {
        exportPrefix: 'procedures.name',
        gqlInclude: ['includeProcedures'] satisfies ControlIncludeVar[],
      },
      size: 220,
      cell: LinkedProceduresCell,
    },
  ]
}

export const mapControlsFilterKey = (key: string, value: unknown): ControlWhereInput => {
  if (isCustomStandardFilter(key, value)) {
    return buildCustomStandardFilterWhere(value)
  }

  return { [key]: value }
}
