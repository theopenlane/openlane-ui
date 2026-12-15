'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { useDebounce } from '@uidotdev/usehooks'
import { SquarePlus, LoaderCircle, Search as SearchIcon } from 'lucide-react'
import { type FC, useEffect, useMemo, useState, useCallback } from 'react'
import { Input } from '@theopenlane/ui/input'
import { Button } from '@theopenlane/ui/button'
import { DataTable } from '@theopenlane/ui/data-table'
import { useOrgTablePagination } from '@/hooks/use-org-table-state'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { useTagsPaginated, useDeleteTag } from '@/lib/graphql-hooks/tag-definition'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { useGetCustomTagColumns } from './custom-tags-table-config'
import { CreateTagSheet } from './create-tag-sheet'
import { useSmartRouter } from '@/hooks/useSmartRouter'
import ColumnVisibilityMenu, { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu'
import { type VisibilityState } from '@theopenlane/ui/table-types'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { canDelete, canEdit } from '@/lib/authz/utils'
import { useSession } from 'next-auth/react'
import { tableActionAnchor } from '@/components/shared/element-anchor/element-anchor'
import { ObjectTypes } from '@repo/codegen/src/type-names'

const DEFAULT_TAGS_COLUMN_VISIBILITY: VisibilityState = {
  type: false,
  createdBy: false,
  createdAt: false,
  updatedBy: false,
  updatedAt: false,
}

const CustomTagsTab: FC = () => {
  const { push } = useSmartRouter()
  const { successNotification, errorNotification } = useNotification()
  const { data: permission } = useOrganizationRoles()
  const { data: session } = useSession()
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.CUSTOM_TAGS, DEFAULT_TAGS_COLUMN_VISIBILITY))

  const [searchValue, setSearchValue] = useState('')
  const debouncedSearch = useDebounce(searchValue, 300)
  const [tagToDelete, setTagToDelete] = useState<{ id: string; name: string } | null>(null)

  const [pagination, setPagination] = useOrgTablePagination(
    {
      ...DEFAULT_PAGINATION,
      pageSize: 10,
      query: { first: 10 },
    },
    TableKeyEnum.CUSTOM_TAGS,
  )

  const { tags, isLoading, isError, paginationMeta } = useTagsPaginated({
    pagination,
    enabled: true,
    where: { nameContainsFold: debouncedSearch },
  })

  const { mutateAsync: deleteTag, isPending: isDeleting } = useDeleteTag()

  const userIds = useMemo(() => {
    if (!tags.length) return []
    const ids = new Set<string>()
    tags.forEach((tag) => {
      if (tag.createdBy) ids.add(tag.createdBy)
      if (tag.updatedBy) ids.add(tag.updatedBy)
    })
    return Array.from(ids)
  }, [tags])

  const { userMap, tokenMap } = useAuthorMaps(userIds)

  const resetPagination = useCallback(() => {
    setPagination((prev) => ({
      ...prev,
      pageIndex: 0,
      page: 1,
      query: { ...prev.query, after: undefined, before: undefined, first: prev.pageSize },
    }))
  }, [setPagination])

  useEffect(() => {
    resetPagination()
  }, [debouncedSearch, resetPagination])

  const handleCreateOpen = () => push({ create: 'true' })
  const handleEditOpen = useCallback((id: string) => push({ id }), [push])

  const handleDeleteConfirm = async () => {
    if (!tagToDelete) return
    try {
      await deleteTag({ deleteTagDefinitionId: tagToDelete.id })
      successNotification({ title: 'Tag Deleted' })
      setTagToDelete(null)
      resetPagination()
    } catch (err) {
      errorNotification({ title: 'Error deleting', description: parseErrorMessage(err) })
    }
  }

  const canEditTags = canEdit(permission?.roles, session)
  const canDeleteTags = canDelete(permission?.roles)

  const { columns, mappedColumns } = useGetCustomTagColumns({
    onEdit: handleEditOpen,
    onDelete: (id) => {
      const tag = tags.find((t) => t?.id === id)
      setTagToDelete(tag ? { id: tag.id, name: tag.name } : null)
    },
    userMap,
    tokenMap,
    canEditTags,
    canDeleteTags,
  })

  return (
    <>
      <TableEmptyStateProvider noun="tag" searchTerm={searchValue} onSearchChange={setSearchValue}>
        <div className="flex items-center gap-3 mb-4">
          <Input
            icon={isLoading ? <LoaderCircle className="animate-spin" size={16} /> : <SearchIcon size={16} />}
            placeholder="Search tags..."
            value={searchValue}
            onChange={(e) => {
              setSearchValue(e.currentTarget.value)
              setPagination((prev) => ({ ...prev, pageIndex: 0, page: 1 }))
            }}
            variant="searchTable"
          />

          <div className="flex grow items-center justify-end gap-3">
            <ColumnVisibilityMenu mappedColumns={mappedColumns} columnVisibility={columnVisibility} setColumnVisibility={setColumnVisibility} storageKey={TableKeyEnum.CUSTOM_TAGS} />

            {canEditTags && (
              <Button className="gap-2" onClick={handleCreateOpen} icon={<SquarePlus />} iconPosition="left" {...tableActionAnchor(ObjectTypes.TAG_DEFINITION, 'create')}>
                Create Tag
              </Button>
            )}
          </div>
        </div>

        <div className="rounded-xl border bg-card">
          <DataTable
            columns={columns}
            data={tags}
            loading={isLoading}
            pagination={pagination}
            onPaginationChange={setPagination}
            paginationMeta={paginationMeta}
            tableKey={TableKeyEnum.CUSTOM_TAGS}
            columnVisibility={columnVisibility}
            setColumnVisibility={setColumnVisibility}
            noDataMarkup={<TableEmptyState />}
          />
        </div>
      </TableEmptyStateProvider>

      {isError && <div className="text-sm text-destructive mt-2">Failed to load tags.</div>}

      <CreateTagSheet resetPagination={resetPagination} />

      <ConfirmationDialog
        open={!!tagToDelete}
        onOpenChange={(open) => !open && setTagToDelete(null)}
        title="Delete Tag"
        description={`Are you sure you want to delete "${tagToDelete?.name}"? This action cannot be undone.`}
        confirmationText={isDeleting ? 'Deleting...' : 'Delete'}
        onConfirm={handleDeleteConfirm}
      />
    </>
  )
}

export default CustomTagsTab
