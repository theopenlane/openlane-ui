'use client'

import React, { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import PlateEditor from '@/components/shared/plate/plate-editor.tsx'
import { usePlateHydration } from '@/components/shared/plate/usePlateHydration'
import { ExportExportFormat, ExportExportType, type ProcedureDiscussionFieldsFragment, type ProcedureByIdFragment } from '@repo/codegen/src/schema.ts'
import { type EditProcedureMetadataFormData } from '../hooks/use-form-schema'
import { type Value } from 'platejs'
import { useSession } from 'next-auth/react'
import { useGetCurrentUser } from '@/lib/graphql-hooks/user.ts'
import useFileExport from '@/components/shared/export/use-file-export.ts'
import usePdfExportDialog from '@/components/shared/export/use-pdf-export-dialog.tsx'

type TDetailsFieldProps = {
  isEditing: boolean
  canEdit: boolean
  onUnsavedSuggestionsChange: (hasUnsavedSuggestions: boolean) => void
  form: UseFormReturn<EditProcedureMetadataFormData>
  procedure: ProcedureByIdFragment
  discussionData?: ProcedureDiscussionFieldsFragment
}

const DetailsField: React.FC<TDetailsFieldProps> = ({ isEditing, canEdit, onUnsavedSuggestionsChange, form, procedure, discussionData }) => {
  const hydrate = usePlateHydration(form)
  const { data: sessionData } = useSession()
  const userId = sessionData?.user.userId
  const { data: userData } = useGetCurrentUser(userId)
  const { handleExport } = useFileExport()

  const { openPdfExportDialog, pdfExportDialog } = usePdfExportDialog({
    onExport: (exportMetadata) =>
      handleExport({
        exportType: ExportExportType.PROCEDURE,
        filters: JSON.stringify({ id: procedure.id }),
        fields: null,
        format: ExportExportFormat.PDF,
        exportMetadata,
      }),
  })

  const readonlyEditorKey = useMemo(() => JSON.stringify(procedure.detailsJSON ?? procedure.details), [procedure.detailsJSON, procedure.details])

  return isEditing ? (
    <div className="w-full mt-4">
      <Controller
        control={form.control}
        name="detailsJSON"
        render={({ field }) => (
          <PlateEditor
            userData={userData}
            initialValue={procedure?.detailsJSON ? (procedure?.detailsJSON as Value) : (procedure?.details ?? undefined)}
            entity={discussionData}
            exportTitle={procedure.name}
            onChange={field.onChange}
            onHydrate={hydrate(field.name)}
            placeholder="Write your procedure description"
          />
        )}
      />
    </div>
  ) : (
    <div className={`!mt-4 min-h-[20px]`}>
      <PlateEditor
        key={readonlyEditorKey}
        userData={userData}
        initialValue={procedure?.detailsJSON ? (procedure?.detailsJSON as Value) : (procedure?.details ?? undefined)}
        entity={discussionData}
        exportTitle={procedure.name}
        readonly={true}
        variant="readonly"
        onExportPdf={openPdfExportDialog}
        canEditDocument={canEdit}
        onUnsavedSuggestionsChange={onUnsavedSuggestionsChange}
      />
      {pdfExportDialog}
    </div>
  )
}

export default DetailsField
