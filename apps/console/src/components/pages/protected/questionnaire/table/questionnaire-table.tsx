'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { DataTable } from '@theopenlane/ui/data-table'
import React, { useCallback, use, useEffect, useMemo, useState } from 'react'
import { getQuestionnaireColumns } from './columns'
import QuestionnaireTableToolbar from '@/components/pages/protected/questionnaire/table/questionnaire-table-toolbar.tsx'
import { QUESTIONNAIRE_SORT_FIELDS } from '@/components/pages/protected/questionnaire/table/table-config.ts'
import { OrderDirection, type Assessment, AssessmentOrderField, type AssessmentWhereInput } from '@repo/codegen/src/schema.ts'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useDebounce } from '@uidotdev/usehooks'
import { useAssessments, useDeleteAssessment } from '@/lib/graphql-hooks/assessment'
import { useRouter } from 'next/navigation'
import { type ColumnDef, type RowData, type VisibilityState } from '@theopenlane/ui/table-types'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { exportToCSV } from '@/utils/exportToCSV'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { resolveAuthorName } from '@/lib/authors'
import { useNotification } from '@/hooks/useNotification'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { whereGenerator } from '@/components/shared/table-filter/where-generator'
import { mapQuestionnaireFilterKey } from './table-config'
import { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu.tsx'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { canDelete, canEdit, hasPermission } from '@/lib/authz/utils.ts'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { SendQuestionnaireDialog } from '@/components/pages/protected/questionnaire/dialog/send-questionnaire-dialog'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { useAssessmentSendPermissionMap } from '@/lib/authz/use-can-send-questionnaire'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { useSession } from 'next-auth/react'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { CreateAssessmentTemplateDialog } from '@/components/pages/protected/questionnaire/dialog/create-assessment-template-dialog'
import { includeQuestionnaireCreation } from '@repo/dally/auth'

export const QuestionnairesTable = () => {
  const router = useRouter()
  const [filters, setFilters] = useState<AssessmentWhereInput | null>(null)
  const { setCrumbs } = use(BreadcrumbContext)
  const { successNotification, errorNotification } = useNotification()
  const [selectedQuestionnaires, setSelectedQuestionnaires] = useState<{ id: string }[]>([])

  const [deleteTarget, setDeleteTarget] = useState<Assessment | null>(null)
  const [sendTarget, setSendTarget] = useState<Assessment | null>(null)
  const [createTemplateTarget, setCreateTemplateTarget] = useState<Assessment | null>(null)

  const { mutateAsync: deleteAssessment } = useDeleteAssessment()
  const { data: permission } = useOrganizationRoles()
  const { data: session } = useSession()

  const [orderBy, setOrderBy] = useOrgTableSort(TableKeyEnum.QUESTIONNAIRE, AssessmentOrderField, [
    {
      field: AssessmentOrderField.updated_at,
      direction: OrderDirection.DESC,
    },
  ])

  const orderByFilter = useMemo(() => orderBy || undefined, [orderBy])

  const defaultVisibility: VisibilityState = {
    id: false,
    updatedBy: false,
    createdBy: false,
    title: false,
    tags: false,
    templateName: false,
  }

  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.QUESTIONNAIRE, defaultVisibility))

  const [searchTerm, setSearchTerm] = useState('')
  const debouncedSearch = useDebounce(searchTerm, 300)

  const whereFilter = useMemo(() => {
    const base: AssessmentWhereInput = {
      nameContainsFold: debouncedSearch,
    }

    const generated = whereGenerator<AssessmentWhereInput>(filters, mapQuestionnaireFilterKey)

    return { ...base, ...generated }
  }, [filters, debouncedSearch])

  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.QUESTIONNAIRE, {
    restorePage: { where: whereFilter, orderBy: orderByFilter, ready: filters !== null },
  })

  const {
    assessments,
    error: queryError,
    isLoading: fetching,
    paginationMeta,
  } = useAssessments({
    where: whereFilter,
    orderBy: orderByFilter,
    pagination,
    enabled: !!filters,
  })

  const userIds = useMemo(() => {
    if (!assessments) return []
    const ids = new Set<string>()
    assessments.forEach((assessment) => {
      if (assessment.createdBy) ids.add(assessment.createdBy)
      if (assessment.updatedBy) ids.add(assessment.updatedBy)
    })
    return Array.from(ids)
  }, [assessments])

  const { userMap, tokenMap, isLoading: fetchingUsers } = useAuthorMaps(userIds)

  const handleViewDetails = useCallback(
    (assessment: Assessment) => {
      router.push(`/automation/questionnaires/${assessment.id}`)
    },
    [router],
  )

  const handleSend = useCallback((assessment: Assessment) => {
    setSendTarget(assessment)
  }, [])

  const handleEdit = useCallback(
    (assessment: Assessment) => {
      router.push(`/automation/questionnaires/questionnaire-editor?id=${assessment.id}`)
    },
    [router],
  )

  const handlePreview = useCallback(
    (assessment: Assessment) => {
      router.push(`/automation/questionnaires/questionnaire-viewer?id=${assessment.id}`)
    },
    [router],
  )

  const handleDelete = useCallback((assessment: Assessment) => {
    setDeleteTarget(assessment)
  }, [])

  const handleTemplateCloning = useCallback((assessment: Assessment) => {
    setCreateTemplateTarget(assessment)
  }, [])

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteAssessment({ deleteAssessmentId: deleteTarget.id })
      successNotification({ title: 'Questionnaire deleted successfully' })
      setDeleteTarget(null)
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({ title: 'Error', description: errorMessage })
    }
  }

  const canSendMap = useAssessmentSendPermissionMap(assessments ?? [])
  const canCreateTemplate = includeQuestionnaireCreation === 'true' && hasPermission(permission?.roles, AccessEnum.CanCreateTemplate, session)

  const { columns, mappedColumns } = getQuestionnaireColumns({
    userMap,
    tokenMap,
    selectedQuestionnaires,
    setSelectedQuestionnaires,
    onSend: handleSend,
    onEdit: handleEdit,
    onPreview: handlePreview,
    onViewDetails: handleViewDetails,
    onCreateTemplate: handleTemplateCloning,
    onDelete: handleDelete,
    canSendMap,
    canEdit: canEdit(permission?.roles, session),
    canDelete: canDelete(permission?.roles),
    canCreateTemplate,
  })

  const getColumnExportKey = <T extends RowData>(col: ColumnDef<T>): string | null => {
    if ('accessorKey' in col && typeof col.accessorKey === 'string') return col.accessorKey
    if ('id' in col && typeof col.id === 'string') return col.id
    return null
  }

  const getExportValue = useCallback(
    (assessment: Assessment, key: string): string | number => {
      switch (key) {
        case 'title': {
          if (assessment.jsonconfig && typeof assessment.jsonconfig === 'object') {
            const title = (assessment.jsonconfig as Record<string, unknown>).title
            return typeof title === 'string' ? title : ''
          }
          return ''
        }
        case 'templateName':
          return assessment.template?.name ?? ''
        case 'tags':
          return assessment.tags?.join(', ') ?? ''
        case 'createdBy':
          return resolveAuthorName(assessment.createdBy, { userMap, tokenMap })
        case 'updatedBy':
          return resolveAuthorName(assessment.updatedBy, { userMap, tokenMap })
        default: {
          const value = assessment[key as keyof Assessment]
          if (typeof value === 'string' || typeof value === 'number') return value
          if (typeof value === 'boolean') return value ? 'Yes' : 'No'
          return ''
        }
      }
    },
    [userMap, tokenMap],
  )

  const handleExport = () => {
    if (!assessments || assessments.length === 0) return
    const exportableColumns = columns
      .filter((col) => {
        const key = getColumnExportKey(col)
        return key !== null && key !== 'select' && key !== 'actions' && typeof col.header === 'string' && columnVisibility[key] !== false
      })
      .map((col) => {
        const key = getColumnExportKey(col) ?? ''
        const label = col.header as string
        return {
          label,
          accessor: (assessment: Assessment) => getExportValue(assessment, key),
        }
      })

    if (exportableColumns.length === 0) return
    exportToCSV(assessments, exportableColumns, 'questionnaires_list')
  }

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Automation', href: '/automation' },
      { label: 'Questionnaires', href: '/automation/questionnaires' },
    ])
  }, [setCrumbs])

  useQueryErrorNotification({ error: queryError, description: 'Failed to load questionnaires' })

  const handleClearSelectedQuestionnaires = () => {
    setSelectedQuestionnaires([])
  }

  return (
    <>
      <div>
        <TableEmptyStateProvider noun="questionnaire" searchTerm={searchTerm} onSearchChange={setSearchTerm}>
          <QuestionnaireTableToolbar
            handleExport={handleExport}
            creating={fetching}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            setFilters={setFilters}
            mappedColumns={mappedColumns}
            columnVisibility={columnVisibility}
            setColumnVisibility={setColumnVisibility}
            exportEnabled={assessments && assessments.length > 0}
            selectedQuestionnaires={selectedQuestionnaires}
            setSelectedQuestionnaires={setSelectedQuestionnaires}
            canEdit={canEdit}
            handleClearSelectedQuestionnaires={handleClearSelectedQuestionnaires}
          />
          <DataTable
            sortFields={QUESTIONNAIRE_SORT_FIELDS}
            onSortChange={setOrderBy}
            columns={columns}
            data={assessments}
            loading={fetching || fetchingUsers}
            pagination={pagination}
            onPaginationChange={setPagination}
            paginationMeta={paginationMeta}
            rowHref={(row) => `/automation/questionnaires/${row.id}`}
            columnVisibility={columnVisibility}
            setColumnVisibility={setColumnVisibility}
            sorting={orderBy}
            tableKey={TableKeyEnum.QUESTIONNAIRE}
            noDataMarkup={<TableEmptyState />}
          />
        </TableEmptyStateProvider>
      </div>

      <SendQuestionnaireDialog
        open={!!sendTarget}
        onOpenChange={(open) => !open && setSendTarget(null)}
        assessmentId={sendTarget?.id}
        assessmentName={sendTarget?.name}
        responseDueDuration={sendTarget?.responseDueDuration}
      />

      <CreateAssessmentTemplateDialog open={!!createTemplateTarget} onOpenChange={(open) => !open && setCreateTemplateTarget(null)} assessment={createTemplateTarget} />

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Questionnaire"
        description={
          <>
            This action cannot be undone. This will permanently remove <b>{deleteTarget?.name}</b> from the organization.
          </>
        }
      />
    </>
  )
}
