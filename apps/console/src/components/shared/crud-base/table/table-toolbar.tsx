'use client'

import React, { useState } from 'react'
import { type ZodObject, type ZodRawShape } from 'zod'
import { ArrowRightLeft, ChevronDown, LoaderCircle, PlusCircle, SearchIcon, Upload } from 'lucide-react'
import Menu from '@/components/shared/menu/menu'
import { type VisibilityState } from '@theopenlane/ui/table-types'
import ColumnVisibilityMenu from '@/components/shared/column-visibility-menu/column-visibility-menu'
import { Input } from '@theopenlane/ui/input'
import { type TAccessRole, type TPermissionData } from '@/types/authz'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import { Button } from '@theopenlane/ui/button'
import { useSmartRouter } from '@/hooks/useSmartRouter'
import { useRouter } from 'next/navigation'
import { canImportWith, getImportRoute } from '@/components/shared/record-import/lib/import-routes'
import { useOpenImport } from '@/components/shared/record-import/lib/use-open-import'
import { type ObjectTypes } from '@repo/codegen/src/type-names'
import { type TableKeyValue } from '@theopenlane/ui/table-key'
import { TableFilter } from '../../table-filter/table-filter'
import { type TQuickFilter } from '../../table-filter/table-filter-helper'
import { type FilterField } from '@/types'
import type { WhereCondition } from '@/types'
import { type TFilterState } from '../../table-filter/filter-storage'
import { GenericBulkEditDialog, type ResponsibilityFieldsMap, type TBulkEditAssociations } from '../dialog/bulk-edit'
import { type EnumOptionsGeneric } from '../page'
import type { BulkDeletePayload, BulkUpdatePayload, CreateMode, TCreateOption } from '../types'
import { getBulkActionFailureDescription } from '../bulk-action-feedback'
import { type Session } from 'next-auth'
import { useSession } from 'next-auth/react'
import { useMergeMode } from '@/components/shared/merge-records/merge-mode-context'
import { cn } from '@theopenlane/ui/lib/utils'
import MenuItem from '@/components/shared/menu/menu-item'
import { MenuActionItem } from '@/components/shared/menu/menu-action-item'
import ExportMenuItem from '@/components/shared/export/export-menu-item'
import { elementAnchor, tableActionAnchor } from '@/components/shared/element-anchor/element-anchor'
import { GroupBySelect, type TGroupByControl } from './group-by-select'

type GenericTableToolbarProps<T extends { id: string }, TWhereInput, TUpdateInput> = {
  entityType: ObjectTypes
  displayName?: string
  displayNamePlural?: string
  handleExport?: () => void
  filterFields?: FilterField[] | undefined
  quickFilters?: TQuickFilter[]
  onFilterChange?: (filters: TWhereInput | null) => void
  columnVisibility?: VisibilityState
  setColumnVisibility?: React.Dispatch<React.SetStateAction<VisibilityState>>
  mappedColumns: {
    accessorKey: string
    header: string
  }[]
  searchTerm: string
  setSearchTerm: (searchTerm: string) => void
  searching?: boolean
  canEdit: (accessRole: TAccessRole[] | undefined, session?: Session | null) => boolean
  permission: TPermissionData | undefined
  handleClearSelected: () => void
  selectedItems: T[]
  setSelectedItems: React.Dispatch<React.SetStateAction<T[]>>
  onBulkDelete?: (ids: string[]) => Promise<BulkDeletePayload>
  onBulkEdit?: (ids: string[], data: TUpdateInput) => Promise<BulkUpdatePayload>
  bulkEditFormSchema?: ZodObject<ZodRawShape>
  storageKey: TableKeyValue
  enumOpts?: EnumOptionsGeneric
  responsibilityFields?: ResponsibilityFieldsMap
  bulkEditFieldLabels?: Record<string, string>
  bulkEditAssociations?: TBulkEditAssociations<TUpdateInput>
  createMode?: CreateMode
  createOptions?: TCreateOption[]
  hideCreate?: boolean
  createPermission?: TAccessRole
  additionalActiveFilterCount?: number
  defaultFilterValues?: TFilterState
  groupBy?: TGroupByControl
}

function GenericTableToolbar<T extends { id: string }, TWhereInput, TUpdateInput>(props: GenericTableToolbarProps<T, TWhereInput, TUpdateInput>) {
  const [isBulkDeleteDialogOpen, setIsBulkDeleteDialogOpen] = useState(false)
  const [isBulkEditDialogOpen, setIsBulkEditDialogOpen] = useState(false)
  const { data: session } = useSession()
  const { available: mergeAvailable, active: mergeModeActive, setActive: setMergeModeActive } = useMergeMode()
  const { onBulkEdit } = props

  const { successNotification, errorNotification } = useNotification()
  const { replace } = useSmartRouter()
  const router = useRouter()

  const entityLabel = props.displayName ?? props.entityType.charAt(0).toUpperCase() + props.entityType.slice(1).toLowerCase()
  const entityLabelPlural = `${entityLabel}s`
  const shouldShowCreationButton = !props.hideCreate && (props.createPermission ? props.permission?.roles.includes(props.createPermission) : props.canEdit(props.permission?.roles, session))
  const openImport = useOpenImport()
  const importRoute = getImportRoute(props.entityType)
  const canImport = importRoute ? canImportWith(importRoute.permission, props.permission?.roles, session ?? null) : false

  const hasMenuItems = mergeAvailable || (!!importRoute && canImport) || !!props.handleExport

  const openCreateSheet = () => {
    if (props.createMode?.type === 'full-page') {
      router.push(props.createMode.route)
      return
    }
    replace({ create: 'true', id: null })
  }

  const handleBulkDelete = async () => {
    if (!props.selectedItems || props.selectedItems.length === 0) {
      errorNotification({
        title: `Missing ${entityLabelPlural.toLowerCase()}`,
        description: `${entityLabelPlural} not found.`,
      })
      return
    }

    try {
      const result = await props.onBulkDelete?.(props.selectedItems.map((item) => item.id))
      if (!result) return

      if (result.notDeletedIDs.length > 0 || result.error) {
        const failedCount = result.notDeletedIDs.length

        errorNotification({
          title: `Some ${entityLabelPlural.toLowerCase()} were not deleted.`,
          description: getBulkActionFailureDescription({ failedCount, singular: 'item', fallback: result.error ?? `Some ${entityLabelPlural.toLowerCase()} were not deleted.` }),
        })
        return
      }

      successNotification({
        title: `Selected ${entityLabelPlural.toLowerCase()} have been successfully deleted.`,
      })
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    } finally {
      setIsBulkDeleteDialogOpen(false)
      props.setSelectedItems([])
    }
  }

  return (
    <>
      <div className="flex items-center gap-2 my-2">
        <Input
          className="bg-transparent w-[280px]"
          icon={props.searching ? <LoaderCircle className="animate-spin" size={16} /> : <SearchIcon size={16} />}
          placeholder="Search"
          value={props.searchTerm}
          onChange={(event) => props.setSearchTerm(event.currentTarget.value)}
          variant="searchTable"
          iconPosition="left"
        />
        <div className="grow flex flex-row items-center gap-2 justify-end">
          <span role="status" aria-live="polite" className="text-sm text-text-informational">
            {mergeModeActive ? 'Merge mode: drag a record onto the one you want to keep.' : ''}
          </span>
          {mergeModeActive && <CancelButton title="Exit merge mode" onClick={() => setMergeModeActive(false)} />}
          <div className={cn('flex flex-row items-center gap-2', mergeModeActive && 'hidden')}>
            {props.selectedItems.length > 0 ? (
              <>
                {props.canEdit(props.permission?.roles, session) && onBulkEdit && props.bulkEditFormSchema && (
                  <>
                    <GenericBulkEditDialog<T, TUpdateInput>
                      open={isBulkEditDialogOpen}
                      onOpenChange={setIsBulkEditDialogOpen}
                      selectedItems={props.selectedItems}
                      setSelectedItems={props.setSelectedItems}
                      schema={props.bulkEditFormSchema as ZodObject<ZodRawShape>}
                      bulkEditMutation={{
                        mutateAsync: ({ ids, input }) => onBulkEdit(ids, input as TUpdateInput),
                      }}
                      enumOpts={props.enumOpts}
                      entityType={props.entityType}
                      displayName={props.displayName}
                      displayNamePlural={props.displayNamePlural}
                      responsibilityFields={props.responsibilityFields}
                      fieldLabels={props.bulkEditFieldLabels}
                      associations={props.bulkEditAssociations}
                    />
                  </>
                )}
                {props.canEdit(props.permission?.roles, session) && props.onBulkDelete && (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      {...tableActionAnchor(props.entityType, 'bulk-delete')}
                      onClick={() => {
                        setIsBulkDeleteDialogOpen(true)
                      }}
                    >
                      {props.selectedItems && props.selectedItems.length > 0 ? `Bulk Delete (${props.selectedItems.length})` : 'Bulk Delete'}
                    </Button>
                  </>
                )}
                {props.canEdit(props.permission?.roles, session) && props.onBulkDelete && (
                  <>
                    <ConfirmationDialog
                      open={isBulkDeleteDialogOpen}
                      onOpenChange={setIsBulkDeleteDialogOpen}
                      onConfirm={handleBulkDelete}
                      title={`Delete selected ${entityLabelPlural.toLowerCase()}?`}
                      description={<>This action cannot be undone. This will permanently delete selected {entityLabelPlural.toLowerCase()}.</>}
                      confirmationText="Delete"
                      confirmationTextVariant="destructive"
                      showInput={false}
                    />
                    <CancelButton
                      onClick={() => {
                        props.handleClearSelected()
                      }}
                    ></CancelButton>
                  </>
                )}
              </>
            ) : (
              <>
                {hasMenuItems && (
                  <Menu
                    closeOnSelect={true}
                    triggerAnchor={tableActionAnchor(props.entityType, 'actions-menu')}
                    content={(close) => (
                      <>
                        {mergeAvailable && (
                          <MenuItem
                            {...tableActionAnchor(props.entityType, 'merge-records')}
                            icon={<ArrowRightLeft size={16} strokeWidth={2} />}
                            onSelect={() => {
                              setMergeModeActive(true)
                              close()
                            }}
                          >
                            Merge records
                          </MenuItem>
                        )}
                        {importRoute && canImport && (
                          <MenuItem
                            {...tableActionAnchor(props.entityType, 'bulk-upload')}
                            icon={<Upload size={16} strokeWidth={2} />}
                            onSelect={() => {
                              close()
                              openImport(importRoute)
                            }}
                          >
                            Bulk Upload
                          </MenuItem>
                        )}
                        {props.handleExport && <ExportMenuItem onExport={props.handleExport} onSelected={close} anchor={tableActionAnchor(props.entityType, 'export')} />}
                      </>
                    )}
                  />
                )}

                {props.groupBy && <GroupBySelect {...props.groupBy} entityType={props.entityType} />}
                {props.mappedColumns && props.columnVisibility && props.setColumnVisibility && (
                  <ColumnVisibilityMenu mappedColumns={props.mappedColumns} columnVisibility={props.columnVisibility} setColumnVisibility={props.setColumnVisibility} storageKey={props.storageKey} />
                )}
                {props.filterFields && (
                  <TableFilter
                    filterFields={props.filterFields}
                    quickFilters={props.quickFilters}
                    onFilterChange={props.onFilterChange as (whereCondition: WhereCondition) => void}
                    pageKey={props.storageKey}
                    additionalActiveFilterCount={props.additionalActiveFilterCount}
                    defaultFilterValues={props.defaultFilterValues}
                  />
                )}
                {shouldShowCreationButton &&
                  (props.createOptions ? (
                    <Menu
                      align="end"
                      triggerAnchor={tableActionAnchor(props.entityType, 'create')}
                      trigger={
                        <Button icon={<PlusCircle />} iconPosition="left">
                          Create
                          <ChevronDown size={14} aria-hidden />
                        </Button>
                      }
                      content={props.createOptions.map(({ key, label, icon, onSelect }) => (
                        <MenuActionItem key={key} action={{ key, label, icon, onClick: onSelect ?? openCreateSheet, anchor: elementAnchor(props.entityType, 'table', 'create', key) }} />
                      ))}
                    />
                  ) : (
                    <Button icon={<PlusCircle />} iconPosition="left" onClick={openCreateSheet} {...tableActionAnchor(props.entityType, 'create')}>
                      Create
                    </Button>
                  ))}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export { GenericTableToolbar }
