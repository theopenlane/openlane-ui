import { type ColumnDef } from '@repo/ui/table-types'
import { Building2 } from 'lucide-react'
import { formatDate } from '@/utils/date'
import { formatCurrencyWithSymbol } from '@/utils/currency'
import { type EntitiesNodeNonNull } from '@/lib/graphql-hooks/entity'
import { type ColumnOptions } from '@/components/shared/crud-base/page'
import { type EntityEntityStatus } from '@repo/codegen/src/schema.ts'
import { VendorStatusBadge } from '@/components/shared/enum-mapper/vendor-enum'
import { AuthorCell } from '@/components/shared/user-display/author-cell'
import { BooleanCell } from '@/components/shared/crud-base/columns/boolean-cell'
import { createSelectColumn } from '@/components/shared/crud-base/columns/select-column'
import { CustomEnumChipCell } from '@/components/shared/crud-base/columns/custom-enum-chip-cell'
import { ResponsibilityCell } from '@/components/shared/crud-base/columns/responsibility-cell'
import { getVendorLogoUrl } from '@/lib/vendor-logo'
import { TruncatedCell } from '@repo/ui/data-table'
import { toHumanLabel } from '@/utils/strings'
import { ExternalLinkValue } from '@/components/shared/external-link/external-link-value'
import { formatAddress } from '@/utils/address'

const renderVendorIdentityCell = (row: EntitiesNodeNonNull, label: string) => {
  const logo = getVendorLogoUrl(row.logoFile)

  return (
    <div className="flex items-center gap-2">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt={label} className="h-full w-full object-contain p-0.5" />
        ) : (
          <Building2 size={16} className="text-muted-foreground" />
        )}
      </div>
      <span>{label}</span>
    </div>
  )
}

export const getColumns = ({ userMap, tokenMap, convertToReadOnly, selectedItems, setSelectedItems }: ColumnOptions): ColumnDef<EntitiesNodeNonNull>[] => {
  return [
    createSelectColumn<EntitiesNodeNonNull>(selectedItems, setSelectedItems),
    { accessorKey: 'id', header: 'ID', size: 120, cell: ({ row }) => <div className="text-muted-foreground">{row.original.id}</div> },
    {
      accessorKey: 'name',
      header: 'Name',
      size: 200,
      cell: ({ row }) => renderVendorIdentityCell(row.original, row.original.name ?? ''),
    },
    {
      accessorKey: 'displayName',
      header: 'Display Name',
      size: 200,
      cell: ({ row }) => renderVendorIdentityCell(row.original, row.original.displayName ?? row.original.name ?? ''),
    },

    {
      accessorKey: 'description',
      header: 'Description',
      size: 200,
      minSize: 150,
      cell: ({ cell }) => {
        const value = cell.getValue() as string
        if (!value) return ''
        return value.includes('slate') ? convertToReadOnly?.(value) || value : <TruncatedCell>{value}</TruncatedCell>
      },
    },
    { accessorKey: 'domains', header: 'Domains', size: 200, cell: ({ cell }) => (cell.getValue() as string[])?.join(', ') || '' },
    {
      accessorKey: 'status',
      header: 'Status',
      size: 150,
      cell: ({ cell }) => {
        const value = cell.getValue() as EntityEntityStatus
        return value ? <VendorStatusBadge status={value} /> : <div>-</div>
      },
    },
    { accessorKey: 'tags', header: 'Tags', size: 180, cell: ({ cell }) => (cell.getValue() as string[])?.join(', ') || '' },
    {
      accessorKey: 'annualSpend',
      header: 'Annual Spend',
      size: 120,
      cell: ({ row }) => (row.original.annualSpend == null ? '' : formatCurrencyWithSymbol(row.original.annualSpend, row.original.spendCurrency)),
    },
    {
      accessorKey: 'approvedForUse',
      header: 'Approved For Use',
      size: 120,
      cell: ({ cell }) => <BooleanCell value={cell.getValue() as boolean | null | undefined} />,
    },
    {
      accessorKey: 'autoRenews',
      header: 'Auto Renews',
      size: 120,
      cell: ({ cell }) => <BooleanCell value={cell.getValue() as boolean | null | undefined} />,
    },
    { accessorKey: 'billingModel', header: 'Billing Model', size: 120 },
    { accessorKey: 'contractEndDate', header: 'Contract End Date', size: 130, cell: ({ cell }) => formatDate(cell.getValue() as string) },
    { accessorKey: 'contractRenewalAt', header: 'Contract Renewal At', size: 130, cell: ({ cell }) => formatDate(cell.getValue() as string) },
    { accessorKey: 'contractStartDate', header: 'Contract Start Date', size: 130, cell: ({ cell }) => formatDate(cell.getValue() as string) },
    {
      accessorKey: 'entityRelationshipStateName',
      header: 'Relationship State',
      size: 150,
      cell: ({ cell }) => <CustomEnumChipCell value={cell.getValue() as string} objectType="entity" field="relationshipState" />,
    },
    {
      accessorKey: 'entitySecurityQuestionnaireStatusName',
      header: 'Security Questionnaire Status',
      size: 180,
      cell: ({ cell }) => <CustomEnumChipCell value={cell.getValue() as string} objectType="entity" field="entitySecurityQuestionnaireStatus" />,
    },
    {
      accessorKey: 'entitySourceTypeName',
      header: 'Source Type',
      size: 120,
      cell: ({ cell }) => <CustomEnumChipCell value={cell.getValue() as string} objectType="entity" field="entitySourceType" />,
    },
    {
      accessorKey: 'entityCategoryName',
      header: 'Category',
      size: 150,
      cell: ({ cell }) => <CustomEnumChipCell value={cell.getValue() as string} objectType="entity" field="category" />,
    },
    { accessorKey: 'vatNumber', header: 'VAT Number', size: 150 },
    {
      accessorKey: 'address',
      header: 'Address',
      size: 220,
      cell: ({ row }) => (row.original.address ? <TruncatedCell>{formatAddress(row.original.address)}</TruncatedCell> : ''),
    },
    { accessorKey: 'environmentName', header: 'Environment', size: 120, cell: ({ cell }) => <CustomEnumChipCell value={cell.getValue() as string} field="environment" /> },
    {
      accessorKey: 'hasSoc2',
      header: 'Has SOC 2',
      size: 100,
      cell: ({ cell }) => <BooleanCell value={cell.getValue() as boolean | null | undefined} />,
    },
    {
      accessorKey: 'internalOwner',
      header: 'Internal Owner',
      size: 160,
      cell: ({ row }) => (
        <ResponsibilityCell
          userMap={userMap}
          user={row.original.internalOwnerUser}
          personnel={row.original.internalOwnerIdentityHolder}
          group={row.original.internalOwnerGroup}
          stringValue={row.original.internalOwner}
        />
      ),
    },
    { accessorKey: 'lastReviewedAt', header: 'Last Reviewed At', size: 130, cell: ({ cell }) => formatDate(cell.getValue() as string) },
    {
      accessorKey: 'mfaEnforced',
      header: 'MFA Enforced',
      size: 100,
      cell: ({ cell }) => <BooleanCell value={cell.getValue() as boolean | null | undefined} />,
    },
    {
      accessorKey: 'mfaSupported',
      header: 'MFA Supported',
      size: 100,
      cell: ({ cell }) => <BooleanCell value={cell.getValue() as boolean | null | undefined} />,
    },
    { accessorKey: 'nextReviewAt', header: 'Next Review At', size: 130, cell: ({ cell }) => formatDate(cell.getValue() as string) },
    { accessorKey: 'renewalRisk', header: 'Renewal Risk', size: 120 },
    {
      accessorKey: 'reviewedBy',
      header: 'Reviewed By',
      size: 160,
      cell: ({ row }) => (
        <ResponsibilityCell
          userMap={userMap}
          user={row.original.reviewedByUser}
          personnel={row.original.reviewedByIdentityHolder}
          group={row.original.reviewedByGroup}
          stringValue={row.original.reviewedBy}
        />
      ),
    },
    { accessorKey: 'riskRating', header: 'Risk Rating', size: 120 },
    { accessorKey: 'riskScore', header: 'Risk Score', size: 100 },
    { accessorKey: 'scopeName', header: 'Scope Name', size: 120, cell: ({ cell }) => <CustomEnumChipCell value={cell.getValue() as string} field="scope" /> },
    { accessorKey: 'soc2PeriodEnd', header: 'SOC 2 Period End', size: 130, cell: ({ cell }) => formatDate(cell.getValue() as string) },
    { accessorKey: 'spendCurrency', header: 'Spend Currency', size: 100 },
    {
      accessorKey: 'ssoEnforced',
      header: 'SSO Enforced',
      size: 100,
      cell: ({ cell }) => <BooleanCell value={cell.getValue() as boolean | null | undefined} />,
    },
    {
      accessorKey: 'statusPageURL',
      header: 'Status Page URL',
      size: 200,
      cell: ({ row }) => <ExternalLinkValue value={row.original.statusPageURL} />,
    },
    { accessorKey: 'terminationNoticeDays', header: 'Termination Notice Days', size: 100 },
    { accessorKey: 'tier', header: 'Tier', size: 100, cell: ({ cell }) => toHumanLabel(cell.getValue() as string) },
    { accessorKey: 'createdAt', header: 'Created At', size: 130, cell: ({ cell }) => formatDate(cell.getValue() as string) },
    {
      accessorKey: 'createdBy',
      header: 'Created By',
      size: 160,
      cell: ({ row }) => <AuthorCell id={row.original.createdBy} userMap={userMap} tokenMap={tokenMap} />,
    },
    { accessorKey: 'updatedAt', header: 'Updated At', size: 130, cell: ({ cell }) => formatDate(cell.getValue() as string) },
    {
      accessorKey: 'updatedBy',
      header: 'Updated By',
      size: 160,
      cell: ({ row }) => <AuthorCell id={row.original.updatedBy} userMap={userMap} tokenMap={tokenMap} />,
    },
  ]
}
