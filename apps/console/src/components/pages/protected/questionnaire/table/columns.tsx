import { type ColumnDef, type Row } from '@theopenlane/ui/table-types'
import { type Assessment, TemplateTemplateKind } from '@repo/codegen/src/schema'
import { type AuthorToken, type AuthorUser } from '@/lib/authors'
import { formatDate, formatTimeSince } from '@/utils/date'
import { AuthorCell } from '@/components/shared/user-display/author-cell'
import { Checkbox } from '@theopenlane/ui/checkbox'
import { Button } from '@theopenlane/ui/button'
import { Badge } from '@theopenlane/ui/badge'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@theopenlane/ui/dropdown-menu'
import { MoreHorizontal, Send, Pencil, Eye, Trash2, FileText, Info, FilePlus } from 'lucide-react'
import TagChip from '@/components/shared/tag-chip.tsx/tag-chip'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@theopenlane/ui/tooltip'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'

type Params = {
  userMap?: Record<string, AuthorUser>
  tokenMap?: Record<string, AuthorToken>
  selectedQuestionnaires: { id: string }[]
  setSelectedQuestionnaires: React.Dispatch<React.SetStateAction<{ id: string }[]>>
  onSend?: (assessment: Assessment) => void
  onEdit?: (assessment: Assessment) => void
  onPreview?: (assessment: Assessment) => void
  onViewDetails?: (assessment: Assessment) => void
  onCreateTemplate?: (assessment: Assessment) => void
  onDelete?: (assessment: Assessment) => void
  canSendMap?: Record<string, boolean>
  canEdit?: boolean
  canDelete?: boolean
  canCreateTemplate?: boolean
}

export const getQuestionnaireColumns = (params?: Params) => {
  const userMap = params?.userMap || {}
  const tokenMap = params?.tokenMap || {}
  const toggleSelection = (questionnaire: { id: string }) => {
    params?.setSelectedQuestionnaires((prev) => {
      const exists = prev.some((c) => c.id === questionnaire.id)
      return exists ? prev.filter((c) => c.id !== questionnaire.id) : [...prev, questionnaire]
    })
  }
  const columns: ColumnDef<Assessment>[] = [
    {
      id: 'select',
      header: ({ table }) => {
        const selected = params?.selectedQuestionnaires ?? []
        const setSelected = params?.setSelectedQuestionnaires
        const currentPageQuestionnaires = table.getRowModel().rows.map((row) => row.original)
        const allSelected = currentPageQuestionnaires.every((questionnaire) => selected.some((sc) => sc.id === questionnaire.id))
        return (
          <div role="presentation" onClick={(e) => e.stopPropagation()}>
            <Checkbox
              aria-label="Select all questionnaires on this page"
              checked={allSelected}
              onCheckedChange={(checked) => {
                if (checked === 'indeterminate' || !setSelected) return

                const newSelections = checked
                  ? [...selected.filter((sq) => !currentPageQuestionnaires.some((c) => c.id === sq.id)), ...currentPageQuestionnaires.map((q) => ({ id: q.id }))]
                  : selected.filter((sq) => !currentPageQuestionnaires.some((c) => c.id === sq.id))

                setSelected(newSelections)
              }}
            />
          </div>
        )
      },
      cell: ({ row }: { row: Row<Assessment> }) => {
        const { id } = row.original
        const isChecked = params?.selectedQuestionnaires.some((c) => c.id === id)

        return (
          <div role="presentation" onClick={(e) => e.stopPropagation()}>
            <Checkbox aria-label={`Select ${row.original.name}`} checked={isChecked} onCheckedChange={() => toggleSelection({ id })} />
          </div>
        )
      },
      size: 50,
      maxSize: 50,
      meta: {
        className: 'max-w-[10%] w-[4%]',
      },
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
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row, cell }) => (
        <div className="flex items-center gap-2">
          <span className="font-bold">{cell.getValue() as string}</span>
          {row.original.systemOwned && (
            <SystemTooltip
              className="bg-border"
              icon={
                <Badge variant="select" className="shrink-0">
                  Openlane Managed
                </Badge>
              }
              content={<p>This questionnaire is managed by Openlane. To make changes you must duplicate it first.</p>}
            />
          )}
          {row.original.template?.kind === TemplateTemplateKind.EXTERNAL_INTAKE && (
            <SystemTooltip
              className="bg-success/16"
              icon={
                <Badge variant="green" className="shrink-0">
                  Object Creation
                </Badge>
              }
              content={<p>Submitting this template automatically creates and updates records in your Openlane organization.</p>}
            />
          )}
        </div>
      ),
      size: 200,
      minSize: 150,
    },
    {
      accessorKey: 'title',
      header: 'Title',
      size: 200,
      accessorFn: (row) => row.jsonconfig?.title ?? '-',
      cell: ({ getValue }) => <span>{getValue() as string}</span>,
    },
    {
      accessorKey: 'assessmentType',
      header: 'Type',
      size: 120,
      cell: ({ cell }) => {
        const value = cell.getValue() as string
        return <Badge variant="outline">{value === 'INTERNAL' ? 'Internal' : 'External'}</Badge>
      },
    },
    {
      id: 'responses',
      header: () => (
        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="flex items-center gap-1 cursor-default">
                Responses
                <Info className="h-3.5 w-3.5 text-muted-foreground" />
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">Completed responses out of total questionnaires sent</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ),
      size: 120,
      cell: ({ row }) => {
        const assessment = row.original as Assessment & {
          completedAssessmentResponses?: { totalCount: number }
        }
        const total = assessment.assessmentResponses?.totalCount ?? 0
        const completed = assessment.completedAssessmentResponses?.totalCount ?? 0
        return (
          <span>
            {completed}/{total}
          </span>
        )
      },
    },
    {
      accessorKey: 'tags',
      header: 'Tags',
      size: 140,
      cell: ({ row }) => {
        const tags = row?.original?.tags
        if (!tags?.length) {
          return '-'
        }
        return (
          <div className="flex gap-2 flex-wrap">
            {tags.map((tag) => (
              <TagChip key={tag} tag={tag} />
            ))}
          </div>
        )
      },
    },
    {
      id: 'templateName',
      header: 'Template Name',
      size: 180,
      accessorFn: (row) => row.template?.name ?? '-',
      cell: ({ getValue }) => <span>{getValue() as string}</span>,
    },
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
      cell: ({ cell }) => <span className="whitespace-nowrap">{formatDate(cell.getValue() as string)}</span>,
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
      cell: ({ cell }) => <span className="whitespace-nowrap">{formatTimeSince(cell.getValue() as string)}</span>,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const isSystemOwned = row.original.systemOwned === true
        const canSend = !!params?.canSendMap?.[row.original.id]
        const canEditQuestionnaire = !!params?.canEdit && !isSystemOwned
        const canDeleteQuestionnaire = !!params?.canDelete && !isSystemOwned
        const canCreateTemplate = !!params?.canCreateTemplate && !isSystemOwned
        const hasAnyAction = canSend || canEditQuestionnaire || canDeleteQuestionnaire || canCreateTemplate || !!params?.onPreview || !!params?.onViewDetails

        if (!hasAnyAction) {
          return null
        }

        return (
          <div role="presentation" onClick={(e) => e.stopPropagation()} className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" aria-label="Questionnaire actions">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-40">
                <DropdownMenuItem onClick={() => params?.onViewDetails?.(row.original)}>
                  <FileText className="h-4 w-4" />
                  View Details
                </DropdownMenuItem>
                {canSend && (
                  <DropdownMenuItem onClick={() => params?.onSend?.(row.original)}>
                    <Send className="h-4 w-4" />
                    Send
                  </DropdownMenuItem>
                )}
                {canEditQuestionnaire && (
                  <DropdownMenuItem onClick={() => params?.onEdit?.(row.original)}>
                    <Pencil className="h-4 w-4" />
                    Edit
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => params?.onPreview?.(row.original)}>
                  <Eye className="h-4 w-4" />
                  Preview
                </DropdownMenuItem>
                {canCreateTemplate && (
                  <DropdownMenuItem onClick={() => params?.onCreateTemplate?.(row.original)}>
                    <FilePlus className="h-4 w-4" />
                    Create Template
                  </DropdownMenuItem>
                )}
                {canDeleteQuestionnaire && (
                  <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={() => params?.onDelete?.(row.original)}>
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
      size: 40,
    },
  ]

  const mappedColumns = columns
    .filter((column): column is ColumnDef<Assessment> & { header: string } => {
      if (typeof column.header !== 'string') return false
      return ('accessorKey' in column && typeof column.accessorKey === 'string') || ('id' in column && typeof column.id === 'string' && column.id !== 'select' && column.id !== 'actions')
    })
    .map((column) => ({
      accessorKey: 'accessorKey' in column && typeof column.accessorKey === 'string' ? column.accessorKey : (column as { id: string }).id,
      header: column.header as string,
    }))

  return { columns, mappedColumns }
}
