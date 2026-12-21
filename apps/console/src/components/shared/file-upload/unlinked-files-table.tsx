'use client'

import React, { useMemo } from 'react'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { type FileWhereInput } from '@repo/codegen/src/schema'
import { LoadingSpinner } from '@/components/shared/loading/loading-spinner'
import ExistingFilesTable, { type TExistingFilesPickerProps } from './existing-files-table'

type TUnlinkedFilesTableProps = TExistingFilesPickerProps & {
  linkedFileIds?: string[]
  isError: boolean
}

const UnlinkedFilesTable: React.FC<TUnlinkedFilesTableProps> = ({ linkedFileIds, isError, ...picker }) => {
  const where = useMemo<FileWhereInput | undefined>(() => (linkedFileIds?.length ? { idNotIn: linkedFileIds } : undefined), [linkedFileIds])

  if (linkedFileIds) {
    return <ExistingFilesTable tableKey={TableKeyEnum.EXISTING_FILES} where={where} {...picker} />
  }

  if (isError) {
    return <p className="text-sm text-destructive">Existing files could not be loaded. Please try again later.</p>
  }

  return <LoadingSpinner label="Loading existing files" className="h-64" />
}

export { UnlinkedFilesTable }
