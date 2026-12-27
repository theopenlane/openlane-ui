'use client'

import React, { useMemo } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import PlateEditor from '@/components/shared/plate/plate-editor.tsx'
import { usePlateHydration } from '@/components/shared/plate/usePlateHydration'
import { type EditPolicyMetadataFormData } from '@/components/pages/protected/policies/view/hooks/use-form-schema.ts'
import { ExportExportFormat, ExportExportType, type InternalPolicyByIdFragment, type PolicyDiscussionFieldsFragment } from '@repo/codegen/src/schema.ts'
import { useSession } from 'next-auth/react'
import { useGetCurrentUser } from '@/lib/graphql-hooks/user.ts'
import { type Value } from 'platejs'
import useFileExport from '@/components/shared/export/use-file-export.ts'
import usePdfExportDialog from '@/components/shared/export/use-pdf-export-dialog.tsx'

type TDetailsFieldProps = {
  isEditing: boolean
  canEdit: boolean
  onUnsavedSuggestionsChange: (hasUnsavedSuggestions: boolean) => void
  form: UseFormReturn<EditPolicyMetadataFormData>
  policy: InternalPolicyByIdFragment
  discussionData?: PolicyDiscussionFieldsFragment
}

const DetailsField: React.FC<TDetailsFieldProps> = ({ isEditing, canEdit, onUnsavedSuggestionsChange, form, policy, discussionData }) => {
  const hydrate = usePlateHydration(form)
  const { data: sessionData } = useSession()
  const userId = sessionData?.user.userId
  const { data: userData } = useGetCurrentUser(userId)
  const { handleExport } = useFileExport()

  const { openPdfExportDialog, pdfExportDialog } = usePdfExportDialog({
    onExport: (exportMetadata) =>
      handleExport({
        exportType: ExportExportType.INTERNAL_POLICY,
        filters: JSON.stringify({ id: policy.id }),
        fields: null,
        format: ExportExportFormat.PDF,
        exportMetadata,
      }),
  })

  const readonlyEditorKey = useMemo(() => JSON.stringify(policy.detailsJSON ?? policy.details), [policy.detailsJSON, policy.details])

  return isEditing ? (
    <div className="w-full relative mt-4">
      <Controller
        control={form.control}
        name="detailsJSON"
        render={({ field }) => (
          <PlateEditor
            key={`${policy.id}-${isEditing ? 'edit' : 'view'}`}
            userData={userData}
            initialValue={policy?.detailsJSON ? (policy?.detailsJSON as Value) : (policy?.details ?? undefined)}
            entity={discussionData}
            exportTitle={policy.name}
            onChange={field.onChange}
            onHydrate={hydrate(field.name)}
            placeholder="Write your policy description"
          />
        )}
      />
    </div>
  ) : (
    <div className="min-h-5">
      <PlateEditor
        key={readonlyEditorKey}
        userData={userData}
        initialValue={policy?.detailsJSON ? (policy?.detailsJSON as Value) : (policy?.details ?? undefined)}
        entity={discussionData}
        exportTitle={policy.name}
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
