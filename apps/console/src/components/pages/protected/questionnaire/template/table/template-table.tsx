'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { DataTable } from '@theopenlane/ui/data-table'
import React, { useCallback, use, useEffect, useMemo, useState } from 'react'
import { getTemplateColumns } from './columns'
import TemplateTableToolbar from '@/components/pages/protected/questionnaire/template/table/template-table-toolbar.tsx'
import { TEMPLATE_SORT_FIELDS } from '@/components/pages/protected/questionnaire/template/table/table-config.ts'
import { OrderDirection, type Template, TemplateOrderField, type TemplateWhereInput, TemplateTemplateKind } from '@repo/codegen/src/schema.ts'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useDebounce } from '@uidotdev/usehooks'
import { useTemplates, useDeleteTemplate, useCreateTemplate } from '@/lib/graphql-hooks/template'
import { useRouter } from 'next/navigation'
import { type ColumnDef, type RowData, type VisibilityState } from '@theopenlane/ui/table-types'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { exportToCSV } from '@/utils/exportToCSV'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { useNotification } from '@/hooks/useNotification'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu.tsx'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { Dialog } from '@theopenlane/ui/dialog'
import { TemplateList } from '@/components/pages/protected/questionnaire/templates'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { hasPermission, canDelete, canEdit } from '@/lib/authz/utils'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { includeQuestionnaireCreation } from '@repo/dally/auth'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { useSession } from 'next-auth/react'

export const TemplatesTable = () => {
  const router = useRouter()
  const [filters, setFilters] = useState<TemplateWhereInput | null>(null)
  const { setCrumbs } = use(BreadcrumbContext)
  const { successNotification, errorNotification } = useNotification()

  const [deleteTarget, setDeleteTarget] = useState<Template | null>(null)
  const [templateToCreateFrom, setTemplateToCreateFrom] = useState<Template | null>(null)
  const [isCreateQuesDialogOpen, setIsCreateQuesDialogOpen] = useState(false)

  const { mutateAsync: deleteTemplate } = useDeleteTemplate()
  const { mutateAsync: createTemplate } = useCreateTemplate()
  const { data: permission } = useOrganizationRoles()
  const { data: session } = useSession()
  const canCreateTemplate = hasPermission(permission?.roles, AccessEnum.CanCreateTemplate, session)
  const canCreateQuestionnaires = includeQuestionnaireCreation === 'true' && canCreateTemplate

  const [orderBy, setOrderBy] = useOrgTableSort(TableKeyEnum.TEMPLATE, TemplateOrderField, [
    {
      field: TemplateOrderField.name,
      direction: OrderDirection.ASC,
    },
  ])

  const orderByFilter = useMemo(() => orderBy || undefined, [orderBy])

  const defaultVisibility: VisibilityState = {
    id: false,
    updatedBy: false,
    createdBy: false,
    description: false,
    environmentName: false,
    kind: false,
    scopeName: false,
  }

  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.TEMPLATE, defaultVisibility))

  const [searchTerm, setSearchTerm] = useState('')
  const debouncedSearch = useDebounce(searchTerm, 300)

  const whereFilter: TemplateWhereInput = useMemo(() => {
    const base: TemplateWhereInput = {
      kindNotIn: [TemplateTemplateKind.TRUSTCENTER_NDA],
      ...filters,
    }

    if (debouncedSearch) {
      base.and = [...(base.and || []), { or: [{ nameContainsFold: debouncedSearch }, { descriptionContainsFold: debouncedSearch }] }]
    }

    return base
  }, [filters, debouncedSearch])

  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.TEMPLATE, {
    restorePage: { where: whereFilter, orderBy: orderByFilter, ready: filters !== null },
  })

  const {
    templates,
    error: queryError,
    isLoading: fetching,
    paginationMeta,
  } = useTemplates({
    where: whereFilter,
    orderBy: orderByFilter,
    pagination,
    enabled: filters !== null,
  })

  const userIds = useMemo(() => {
    if (!templates) return []
    const ids = new Set<string>()
    templates.forEach((template) => {
      if (template.createdBy) ids.add(template.createdBy)
      if (template.updatedBy) ids.add(template.updatedBy)
    })
    return Array.from(ids)
  }, [templates])

  const { userMap, tokenMap, isLoading: fetchingUsers } = useAuthorMaps(userIds)

  const handleEdit = useCallback(
    (template: Template) => {
      router.push(`/automation/questionnaires/templates/template-editor?id=${template.id}`)
    },
    [router],
  )

  const handleDelete = useCallback((template: Template) => {
    setDeleteTarget(template)
  }, [])

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteTemplate({ deleteTemplateId: deleteTarget.id })
      successNotification({ title: 'Template deleted successfully' })
      setDeleteTarget(null)
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({ title: 'Error', description: errorMessage })
    }
  }

  const handleCreateQuestionnaire = useCallback((template: Template) => {
    setTemplateToCreateFrom(template)
    setIsCreateQuesDialogOpen(true)
  }, [])

  const handleDuplicate = useCallback(
    async (template: Template) => {
      try {
        const result = await createTemplate({
          input: {
            name: `Copy of ${template.name}`,
            description: template.description ?? undefined,
            jsonconfig: template.jsonconfig,
            uischema: template.uischema ?? undefined,
            kind: template.kind ?? undefined,
            templateType: template.templateType,
            environmentName: template.environmentName ?? undefined,
            scopeName: template.scopeName ?? undefined,
            tags: template.tags ?? undefined,
            transformConfiguration: template.transformConfiguration ?? undefined,
          },
        })
        successNotification({ title: 'Template duplicated successfully' })
        const newId = result?.createTemplate?.template?.id
        if (newId) {
          router.push(`/automation/questionnaires/templates/template-viewer?id=${newId}`)
        }
      } catch (error) {
        const errorMessage = parseErrorMessage(error)
        errorNotification({ title: 'Error', description: errorMessage })
      }
    },
    [createTemplate, successNotification, errorNotification, router],
  )

  const { columns, mappedColumns } = getTemplateColumns({
    userMap,
    tokenMap,
    onEdit: handleEdit,
    onDelete: handleDelete,
    onCreateQuestionnaire: handleCreateQuestionnaire,
    onDuplicate: handleDuplicate,
    canEdit: canEdit(permission?.roles, session),
    canDelete: canDelete(permission?.roles),
    canCreateQuestionnaire: canCreateQuestionnaires,
    canDuplicate: canCreateTemplate,
  })

  function isVisibleColumn<T extends RowData>(col: ColumnDef<T>): col is ColumnDef<T> & { accessorKey: string; header: string } {
    return 'accessorKey' in col && typeof col.accessorKey === 'string' && typeof col.header === 'string' && columnVisibility[col.accessorKey] !== false
  }
  const handleExport = () => {
    if (!templates || templates.length === 0) return
    const exportableColumns = columns.filter(isVisibleColumn).map((col) => {
      const key = col.accessorKey as keyof Template
      const label = col.header
      return {
        label,
        accessor: (template: Template) => {
          const value = template[key]
          if (typeof value === 'boolean') return value ? 'Yes' : 'No'
          return typeof value === 'string' || typeof value === 'number' ? value : ''
        },
      }
    })
    exportToCSV(templates, exportableColumns, 'templates_list')
  }

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Automation', href: '/automation' },
      { label: 'Questionnaires', href: '/automation/questionnaires' },
      { label: 'Templates', href: '/automation/questionnaires/templates' },
    ])
  }, [setCrumbs])

  useQueryErrorNotification({ error: queryError, description: 'Failed to load templates' })

  return (
    <>
      <div>
        <TableEmptyStateProvider noun="template" searchTerm={searchTerm} onSearchChange={setSearchTerm}>
          <TemplateTableToolbar
            handleExport={handleExport}
            creating={fetching}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            setFilters={setFilters}
            mappedColumns={mappedColumns}
            columnVisibility={columnVisibility}
            setColumnVisibility={setColumnVisibility}
            exportEnabled={templates && templates.length > 0}
          />
          <DataTable
            sortFields={TEMPLATE_SORT_FIELDS}
            onSortChange={setOrderBy}
            columns={columns}
            data={templates}
            loading={fetching || fetchingUsers}
            pagination={pagination}
            onPaginationChange={setPagination}
            paginationMeta={paginationMeta}
            rowHref={(row) => `/automation/questionnaires/templates/template-viewer?id=${row.id}`}
            columnVisibility={columnVisibility}
            setColumnVisibility={setColumnVisibility}
            sorting={orderBy}
            tableKey={TableKeyEnum.TEMPLATE}
            noDataMarkup={<TableEmptyState />}
          />
        </TableEmptyStateProvider>
      </div>

      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Template"
        description={
          <>
            This action cannot be undone. This will permanently remove <b>{deleteTarget?.name}</b> from the organization.
          </>
        }
      />

      <Dialog
        open={isCreateQuesDialogOpen}
        onOpenChange={(open) => {
          setIsCreateQuesDialogOpen(open)
          if (!open) {
            setTemplateToCreateFrom(null)
          }
        }}
      >
        <TemplateList
          initialTemplateId={templateToCreateFrom?.id}
          onCreateSuccess={() => {
            setIsCreateQuesDialogOpen(false)
            setTemplateToCreateFrom(null)
          }}
        />
      </Dialog>
    </>
  )
}
