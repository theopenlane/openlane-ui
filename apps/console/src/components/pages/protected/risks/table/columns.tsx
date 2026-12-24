import { type ColumnDef } from '@theopenlane/ui/table-types'
import { type RiskRiskImpact, type RiskRiskLikelihood, type RiskRiskStatus, type RiskTableFieldsFragment } from '@repo/codegen/src/schema.ts'
import { type AuthorToken, type AuthorUser } from '@/lib/authors'
import React from 'react'
import RiskLabel, { riskLikelihoodStyle } from '@/components/pages/protected/risks/risk-label.tsx'
import { RiskScoreOfKind } from '../scoring/preferred-risk-score'
import { riskLevelMeta } from '@/lib/risk-scoring'
import { AuthorCell } from '@/components/shared/user-display/author-cell'
import { DateCell } from '@/components/shared/crud-base/columns/date-cell'
import { createSelectColumn } from '@/components/shared/crud-base/columns/select-column'
import { RelatedControlsCell } from '@/components/shared/crud-base/columns/related-controls-cell'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { type RiskIncludeVars } from '@/lib/graphql-hooks/risk'
import RiskResponsibilityCell from './risk-responsibility-cell'

type Params = {
  userMap: Record<string, AuthorUser>
  tokenMap?: Record<string, AuthorToken>
  convertToReadOnly?: (value: string, depth: number) => React.ReactNode
  selectedRisks: { id: string }[]
  setSelectedRisks: React.Dispatch<React.SetStateAction<{ id: string }[]>>
  isEditAllowed?: boolean
  showLinkedControls?: boolean
}

const renderImpact = (impact: RiskRiskImpact | null) => (impact ? riskLevelMeta(impact).label : '-')

const renderLikelihood = (likelihood: RiskRiskLikelihood | null) => (likelihood ? riskLikelihoodStyle(likelihood, true) : '-')

export const linkedControlsColumn: ColumnDef<RiskTableFieldsFragment> = {
  accessorKey: 'controls',
  header: 'Linked Controls',
  size: 260,
  meta: {
    gqlInclude: ['includeLinkedControls'] satisfies (keyof RiskIncludeVars)[],
    exportFields: ['controls.refCode', 'subcontrols.refCode'],
  },
  cell: ({ row }) => {
    const { controls, subcontrols } = row.original
    if (!controls || !subcontrols) return <Skeleton height={14} className="w-full max-w-[160px] rounded-md" />
    return <RelatedControlsCell controlEdges={controls.edges} subcontrolEdges={subcontrols.edges} />
  },
}

export const getRiskColumns = ({ userMap, tokenMap, convertToReadOnly, selectedRisks, setSelectedRisks, isEditAllowed = true, showLinkedControls = false }: Params) => {
  const columns: ColumnDef<RiskTableFieldsFragment>[] = [
    createSelectColumn<RiskTableFieldsFragment>(selectedRisks, setSelectedRisks),
    {
      accessorKey: 'id',
      header: 'ID',
      size: 270,
      cell: ({ row }) => <div className="text-muted-foreground">{row.original.id}</div>,
    },
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ cell }) => <div className="font-bold">{cell.getValue() as string}</div>,
      size: 200,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ cell }) => (
        <div className="flex items-center space-x-2">
          <RiskLabel status={(cell.getValue() as RiskRiskStatus) || ''} isEditing={false} />
        </div>
      ),
      minSize: 120,
    },
    {
      accessorKey: 'riskKindName',
      header: 'Type',
      size: 100,
      cell: ({ cell }) => (
        <div className="flex items-center space-x-2">
          <RiskLabel fieldName="riskKindName" riskKindName={(cell.getValue() as string) || ''} isEditing={false} />
        </div>
      ),
      minSize: 150,
    },
    {
      accessorKey: 'riskCategoryName',
      header: 'Category',
      cell: ({ cell }) => (
        <div className="flex items-center space-x-2">
          <RiskLabel fieldName="riskCategoryName" riskCategoryName={cell.getValue() as string} isEditing={false} />
        </div>
      ),
      size: 150,
      minSize: 150,
    },
    {
      accessorKey: 'score',
      header: 'Score',
      cell: ({ row }) => <RiskScoreOfKind risk={row.original} kind="inherent" />,
      size: 120,
    },
    {
      accessorKey: 'residualScore',
      header: 'Residual Score',
      cell: ({ row }) => <RiskScoreOfKind risk={row.original} kind="residual" />,
      size: 140,
    },
    {
      accessorKey: 'stakeholderName',
      header: 'Stakeholder',
      cell: ({ row }) => <RiskResponsibilityCell risk={row.original} field="stakeholder" isEditAllowed={isEditAllowed} />,
      size: 120,
    },
    {
      accessorKey: 'businessCosts',
      header: 'Business Costs',
      cell: ({ cell }) => convertToReadOnly?.(cell.getValue() as string, 0) || '',
      size: 200,
    },
    {
      accessorKey: 'delegateName',
      header: 'Delegate',
      size: 160,
      cell: ({ row }) => <RiskResponsibilityCell risk={row.original} field="delegate" isEditAllowed={isEditAllowed} />,
    },
    {
      accessorKey: 'details',
      header: 'Details',
      cell: ({ cell }) => convertToReadOnly?.(cell.getValue() as string, 0) || '',
      size: 500,
    },
    {
      accessorKey: 'impact',
      header: 'Impact',
      cell: ({ row }) => renderImpact(row.original.impact),
      size: 180,
    },
    {
      accessorKey: 'likelihood',
      header: 'Likelihood',
      cell: ({ row }) => renderLikelihood(row.original.likelihood),
      size: 180,
    },
    {
      accessorKey: 'residualImpact',
      header: 'Residual Impact',
      cell: ({ row }) => renderImpact(row.original.residualImpact),
      size: 180,
    },
    {
      accessorKey: 'residualLikelihood',
      header: 'Residual Likelihood',
      cell: ({ row }) => renderLikelihood(row.original.residualLikelihood),
      size: 180,
    },
    {
      accessorKey: 'mitigation',
      header: 'Mitigation',
      cell: ({ cell }) => convertToReadOnly?.(cell.getValue() as string, 0) || '',
      size: 400,
    },
    ...(showLinkedControls ? [linkedControlsColumn] : []),
    {
      accessorKey: 'createdBy',
      header: 'Created by',
      size: 200,
      cell: ({ row }) => <AuthorCell id={row.original.createdBy} userMap={userMap} tokenMap={tokenMap} />,
    },
    {
      accessorKey: 'createdAt',
      header: 'Created At',
      size: 150,
      cell: ({ cell }) => <DateCell value={cell.getValue() as string} />,
    },
    {
      accessorKey: 'updatedBy',
      header: 'Updated By',
      size: 200,
      cell: ({ row }) => <AuthorCell id={row.original.updatedBy} userMap={userMap} tokenMap={tokenMap} />,
    },
    {
      accessorKey: 'updatedAt',
      header: 'Last Updated',
      size: 100,
      cell: ({ cell }) => <DateCell value={cell.getValue() as string} variant="timesince" />,
    },
  ]

  const mappedColumns = columns
    .filter((column): column is { accessorKey: string; header: string } => 'accessorKey' in column && typeof column.accessorKey === 'string' && 'header' in column && typeof column.header === 'string')
    .map((column) => ({
      accessorKey: column.accessorKey,
      header: column.header,
    }))

  return { columns, mappedColumns }
}
