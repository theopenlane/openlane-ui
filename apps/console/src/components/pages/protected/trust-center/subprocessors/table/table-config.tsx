'use client'

import { type ColumnDef } from '@theopenlane/ui/table-types'
import { Checkbox } from '@theopenlane/ui/checkbox'
import { defineFilterFields } from '@/types'
import { SubprocessorsFilterIcons } from '@/components/shared/enum-mapper/subprocessors-enum'
import { CountryFlag } from '@theopenlane/ui/country-flag'
import { formatDate, formatTimeSince } from '@/utils/date'
import { AuthorCell } from '@/components/shared/user-display/author-cell'
import { type TrustCenterSubprocessorWhereInput } from '@repo/codegen/src/schema'
import { type AuthorToken, type AuthorUser } from '@/lib/authors'
import { TruncatedCell } from '@theopenlane/ui/data-table'
import { createRowActionsColumn } from '@/components/shared/crud-base/columns/row-actions-column'
import { Pencil, Trash2 } from 'lucide-react'
import { StoredLogoImage } from '@/components/shared/stored-logo/stored-logo-image'

export type SubprocessorTableItem = {
  id: string
  name: string
  description: string
  logoFileId: string | null
  logoRemoteURL: string | null
  category: string | null
  countries: string[]
  createdAt: string | null
  createdBy: string | null
  updatedAt: string | null
  updatedBy: string | null
}

type Params = {
  selectedRows: { id: string }[]
  setSelectedRows: React.Dispatch<React.SetStateAction<{ id: string }[]>>
  userMap: Record<string, AuthorUser>
  tokenMap?: Record<string, AuthorToken>
  canEditSubprocessor: boolean
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}

type ColumnConfig = {
  columns: ColumnDef<SubprocessorTableItem>[]
  mappedColumns: { accessorKey: string; header: string }[]
}

export const getSubprocessorsColumns = ({ selectedRows, setSelectedRows, userMap, tokenMap, canEditSubprocessor, onEdit, onDelete }: Params): ColumnConfig => {
  const toggleSelection = (row: { id: string }) => {
    setSelectedRows((prev) => {
      const exists = prev.some((r) => r.id === row.id)
      return exists ? prev.filter((r) => r.id !== row.id) : [...prev, row]
    })
  }

  const columns: ColumnDef<SubprocessorTableItem>[] = [
    {
      id: 'select',
      header: ({ table }) => {
        const rows = table.getRowModel().rows.map((r) => r.original)
        const allSelected = rows.every((r) => selectedRows.some((s) => s.id === r.id))

        return (
          <div role="presentation" onClick={(e) => e.stopPropagation()}>
            <Checkbox
              aria-label="Select all subprocessors on this page"
              checked={allSelected}
              onCheckedChange={(checked) => {
                const newSelection = checked
                  ? [...selectedRows.filter((s) => !rows.some((r) => r.id === s.id)), ...rows.map((r) => ({ id: r.id }))]
                  : selectedRows.filter((s) => !rows.some((r) => r.id === s.id))
                setSelectedRows(newSelection)
              }}
            />
          </div>
        )
      },
      cell: ({ row }) => {
        const isChecked = selectedRows.some((r) => r.id === row.original.id)

        return (
          <div role="presentation" onClick={(e) => e.stopPropagation()}>
            <Checkbox aria-label={`Select ${row.original.name}`} checked={isChecked} onCheckedChange={() => toggleSelection({ id: row.original.id })} />
          </div>
        )
      },
      size: 50,
      maxSize: 50,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
    },

    {
      accessorKey: 'name',
      header: 'Name',
      meta: {
        exportPrefix: 'subprocessor.name',
      },
      size: 200,
      maxSize: 300,
      minSize: 80,
      cell: ({ row }) => {
        return (
          <div className="flex items-center gap-2">
            <StoredLogoImage fileId={row.original.logoFileId} remoteUrl={row.original.logoRemoteURL} alt={row.original.name} size={32} className="rounded-md object-contain bg-white border" />
            <span>{row.original.name}</span>
          </div>
        )
      },
    },
    {
      accessorKey: 'description',
      header: 'Description',
      cell: ({ row }) => <TruncatedCell>{row.original.description || '—'}</TruncatedCell>,
      meta: {
        exportPrefix: 'subprocessor.description',
      },
      minSize: 160,
    },
    {
      accessorKey: 'countries',
      header: 'Countries',
      meta: {
        exportPrefix: 'countries',
      },
      cell: ({ row }) => {
        const codes = row.original.countries ?? []

        if (!codes.length) return '—'

        return (
          <div className="flex items-center gap-1 flex-wrap">
            {codes.map((iso3) => (
              <CountryFlag key={iso3} value={iso3} />
            ))}
          </div>
        )
      },
      size: 100,
      maxSize: 160,
      minSize: 80,
    },

    {
      accessorKey: 'category',
      header: 'Category',
      cell: ({ row }) => row.original.category || '—',
      size: 180,
      maxSize: 200,
      minSize: 180,
    },

    {
      accessorKey: 'createdAt',
      header: 'Created At',
      maxSize: 200,
      size: 150,
      cell: ({ cell }) => <span className="whitespace-nowrap">{formatDate(cell.getValue() as string)}</span>,
    },

    {
      header: 'Created by',
      accessorKey: 'createdBy',
      maxSize: 200,
      size: 150,
      cell: ({ row }) => <AuthorCell id={row.original.createdBy} userMap={userMap} tokenMap={tokenMap} />,
    },

    {
      accessorKey: 'updatedAt',
      header: 'Last Updated',
      size: 100,
      cell: ({ cell }) => <span className="whitespace-nowrap">{formatTimeSince(cell.getValue() as string)}</span>,
    },

    {
      header: 'Updated By',
      accessorKey: 'updatedBy',
      size: 200,
      cell: ({ row }) => <AuthorCell id={row.original.updatedBy} userMap={userMap} tokenMap={tokenMap} />,
    },
  ]

  if (canEditSubprocessor) {
    columns.push(
      createRowActionsColumn<SubprocessorTableItem>({
        actions: [
          { label: 'Edit', icon: <Pencil size={16} />, onClick: (row) => onEdit(row.id) },
          { label: 'Delete', icon: <Trash2 size={16} />, onClick: (row) => onDelete(row.id) },
        ],
      }),
    )
  }

  const mappedColumns = columns
    .filter((column): column is { accessorKey: string; header: string } => 'accessorKey' in column && typeof column.accessorKey === 'string' && typeof column.header === 'string')
    .map((column) => ({
      accessorKey: column.accessorKey,
      header: column.header,
    }))

  return { columns, mappedColumns }
}

export const getSubprocessorsFilterFields = (enumOptions: { value: string; label: string }[]) =>
  defineFilterFields<TrustCenterSubprocessorWhereInput>()([
    {
      key: 'trustCenterSubprocessorKindNameIn',
      label: 'Category',
      type: 'multiselect',
      options: enumOptions,
      icon: SubprocessorsFilterIcons.Category,
    },
  ])
