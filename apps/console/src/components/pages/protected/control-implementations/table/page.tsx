'use client'

import React, { useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { type UpdateControlImplementationInput } from '@repo/codegen/src/schema'
import { GenericTablePage } from '@/components/shared/crud-base/page'
import { useBulkDeleteControlImplementation, useBulkEditControlImplementation } from '@/lib/graphql-hooks/control-implementation'
import { organizationStandardsWhere } from '@/constants/standards'
import { TableSkeleton } from '@/components/shared/skeleton/table-skeleton'
import { useOrganization } from '@/hooks/useOrganization'
import { useStandardsSelect } from '@/lib/graphql-hooks/standard'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { CONTROL_IMPLEMENTATIONS_HREF, controlImplementationHref, controlImplementationLinkedControlSearchWhere } from '@/utils/control-implementation'
import CreateControlImplementationSheet from '../../controls/tabs/implementation/control-implementation-components/create-control-implementation-sheet'
import useFormSchema from '../../controls/tabs/implementation/control-implementation-components/form/use-form-schema'
import { getColumns } from './columns'
import TableComponent from './table'
import {
  breadcrumbs,
  bulkEditFieldLabels,
  bulkEditFieldSchema,
  getControlImplementationQuickFilters,
  getFilterFields,
  mapFilterKey,
  statusOptions,
  transformFilters,
  visibilityFields,
} from './table-config'
import { ControlImplementationBulkResponsibilityPicker } from './bulk-responsibility-picker'
import { CONTROL_IMPLEMENTATION_DELEGATE, CONTROL_IMPLEMENTATION_OWNER } from '../control-implementation-responsibility'
import { type ResponsibilityFieldsMap } from '@/components/shared/crud-base/dialog/bulk-edit'
import { type ControlImplementationTablePageConfig, defaultSorting, displayName, displayNamePlural, objectName, objectType, orderFieldEnum, tableKey } from './types'

const VIEW_EDIT_MODE = { type: 'full-page', route: CONTROL_IMPLEMENTATIONS_HREF } as const
const ENUM_OPTIONS = { statusOptions }
const RESPONSIBILITY_FIELDS: ResponsibilityFieldsMap = {
  internalOwner: { ...CONTROL_IMPLEMENTATION_OWNER, renderPicker: (props) => <ControlImplementationBulkResponsibilityPicker responsibility="owner" {...props} /> },
  delegate: { ...CONTROL_IMPLEMENTATION_DELEGATE, renderPicker: (props) => <ControlImplementationBulkResponsibilityPicker responsibility="delegate" {...props} /> },
}

const ControlImplementationsPage: React.FC = () => {
  const router = useRouter()
  const { form } = useFormSchema()
  const { currentOrgId } = useOrganization()
  const { data: session } = useSession()
  const userId = session?.user?.userId
  const quickFilters = useMemo(() => getControlImplementationQuickFilters(userId), [userId])
  const { standardOptions, isPending: isLoadingStandards } = useStandardsSelect({ where: organizationStandardsWhere(currentOrgId), enabled: !!currentOrgId })
  const filterFields = useMemo(() => getFilterFields(standardOptions), [standardOptions])
  const { mutateAsync: bulkDelete } = useBulkDeleteControlImplementation()
  const { mutateAsync: bulkEdit } = useBulkEditControlImplementation()

  const openImplementation = useCallback((id: string) => router.push(controlImplementationHref(id)), [router])

  const tableConfig: ControlImplementationTablePageConfig = {
    objectType,
    objectName,
    displayName,
    displayNamePlural,
    tableKey,
    orderFieldEnum,
    defaultSorting,
    defaultVisibility: visibilityFields,
    filterFields,
    mapFilterKey,
    transformFilters,
    quickFilters,
    searchFields: ['titleContainsFold', 'detailsContainsFold'],
    buildSearchWhere: controlImplementationLinkedControlSearchWhere,
    breadcrumbs,
    form,
    getColumns,
    TableComponent,
    viewEditMode: VIEW_EDIT_MODE,
    createPermission: AccessEnum.CanCreateControlImplementation,
    renderDetailView: ({ isCreate, onClose }) => (
      <CreateControlImplementationSheet
        open={isCreate}
        onOpenChange={(open) => {
          if (!open) onClose()
        }}
        showControlPicker
        onCreated={openImplementation}
      />
    ),
    onBulkDelete: async (ids: string[]) => (await bulkDelete({ ids })).deleteBulkControlImplementation,
    onBulkEdit: async (ids: string[], input: UpdateControlImplementationInput) => (await bulkEdit({ ids, input })).updateBulkControlImplementation,
    bulkEditFormSchema: bulkEditFieldSchema,
    bulkEditFieldLabels,
    responsibilityFields: RESPONSIBILITY_FIELDS,
    enumOpts: ENUM_OPTIONS,
  }

  if (isLoadingStandards) return <TableSkeleton />

  return <GenericTablePage {...tableConfig} />
}

export default ControlImplementationsPage
