import { activatable } from '@theopenlane/ui/lib/a11y'
import { useGetEvidenceWithFilesPaginated, useUpdateEvidence } from '@/lib/graphql-hooks/evidence.ts'
import { FileOrderField, OrderDirection } from '@repo/codegen/src/schema.ts'
import React, { useState } from 'react'
import { DataTable } from '@theopenlane/ui/data-table'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { DEFAULT_PAGINATION } from '@/constants/pagination.ts'
import { fileColumns, type TFile } from '@/components/pages/protected/controls/control-evidence-files/table/columns.tsx'
import { EVIDENCE_FILES_SORT_FIELDS } from '@/components/pages/protected/controls/control-evidence-files/table/table-config.ts'
import { EvidenceAddFilesDialog } from '@/components/pages/protected/evidence/evidence-add-files-dialog'
import { Download, Trash2 } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { useDownloadStoredFiles } from '@/lib/graphql-hooks/stored-file'
import { useNotification } from '@/hooks/useNotification'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import FilePreviewDialog from '@/components/shared/file-preview/file-preview-dialog'
import { getFileActionsColumn } from '@/components/shared/file-table/file-actions-column'

type TControlEvidenceFiles = {
  evidenceID: string
  editAllowed: boolean
}

const EvidenceFiles: React.FC<TControlEvidenceFiles> = ({ evidenceID, editAllowed }) => {
  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, TableKeyEnum.EVIDENCE_FILES)
  const [deleteDialogIsOpen, setDeleteDialogIsOpen] = useState(false)
  const [deleteFileInfo, setDeleteFileInfo] = useState<{
    id: string | null
    name: string | null
  }>({ id: null, name: null })
  const [previewFile, setPreviewFile] = useState<TFile | null>(null)
  const [previewIsOpen, setPreviewIsOpen] = useState(false)
  const { successNotification, errorNotification } = useNotification()
  const [orderBy, setOrderBy] = useOrgTableSort(TableKeyEnum.EVIDENCE_FILES, FileOrderField, [
    {
      field: FileOrderField.created_at,
      direction: OrderDirection.ASC,
    },
  ])
  const { files, isLoading: fetching, isError, pageInfo, totalCount } = useGetEvidenceWithFilesPaginated({ evidenceId: evidenceID, orderBy: orderBy, pagination: pagination })
  const { mutateAsync: updateEvidence } = useUpdateEvidence()
  const presentFiles = files.filter((file) => !!file)
  const { mutate: downloadFiles, isPending: isDownloading } = useDownloadStoredFiles()

  const handleDeleteFile = async () => {
    if (!deleteFileInfo.id) {
      return
    }

    try {
      await updateEvidence({
        updateEvidenceId: evidenceID,
        input: {
          removeFileIDs: [deleteFileInfo.id],
        },
      })
      setDeleteFileInfo({ id: null, name: null })
      successNotification({
        title: 'Evidence Updated',
        description: 'The evidence has been successfully updated.',
      })
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  const fileActionsColumn = getFileActionsColumn<TFile>({
    onPreview: (file) => {
      setPreviewFile(file)
      setPreviewIsOpen(true)
    },
    trailingAction: (file) => (
      <SystemTooltip
        icon={
          <p
            className="flex items-center gap-1 cursor-pointer"
            {...activatable(() => {
              setDeleteDialogIsOpen(true)
              setDeleteFileInfo({ id: file.id, name: file.providedFileName })
            })}
          >
            <Trash2 size={16} />
          </p>
        }
        content={<p>Delete</p>}
      />
    ),
  })

  const columns = [...fileColumns, fileActionsColumn]

  if (isError) {
    return <p className="text-red-500">Error loading evidence files</p>
  }

  return (
    <div className="mt-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-lg">Provided files</p>
        <div className="flex items-center gap-2">
          {editAllowed && <EvidenceAddFilesDialog evidenceID={evidenceID} />}
          <Button
            variant="secondary"
            icon={<Download />}
            iconPosition="left"
            onClick={() => downloadFiles(presentFiles)}
            loading={isDownloading}
            disabled={isDownloading || !presentFiles.some((file) => file.downloadURL)}
          >
            Download All
          </Button>
        </div>
      </div>

      <DataTable
        columns={columns}
        sortFields={EVIDENCE_FILES_SORT_FIELDS}
        sorting={orderBy}
        onSortChange={setOrderBy}
        data={presentFiles}
        loading={fetching}
        pagination={pagination}
        onPaginationChange={setPagination}
        paginationMeta={{ totalCount: totalCount, pageInfo: pageInfo, isLoading: fetching }}
        tableKey={TableKeyEnum.EVIDENCE_FILES}
      />

      <ConfirmationDialog
        open={deleteDialogIsOpen}
        onOpenChange={setDeleteDialogIsOpen}
        onConfirm={handleDeleteFile}
        title={`Delete File`}
        description={
          <>
            This action cannot be undone. This will permanently remove <b>{deleteFileInfo.name}</b> from the control.
          </>
        }
      />

      <FilePreviewDialog file={previewFile} open={previewIsOpen} onOpenChange={setPreviewIsOpen} />
    </div>
  )
}

export default EvidenceFiles
