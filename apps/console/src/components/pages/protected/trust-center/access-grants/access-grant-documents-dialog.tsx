'use client'

import React, { useMemo, useState } from 'react'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'
import { Checkbox } from '@theopenlane/ui/checkbox'
import { Label } from '@theopenlane/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { AccessGrantAccessGrantScope, TrustCenterDocAccessGrantApprovalMethod, TrustCenterDocTrustCenterDocumentVisibility } from '@repo/codegen/src/schema'
import { SaveButton } from '@/components/shared/save-button/save-button'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { useGetTrustCenterDocs } from '@/lib/graphql-hooks/trust-center-doc'
import { type AccessGrantNode, useUpdateAccessGrant } from '@/lib/graphql-hooks/access-grant'
import { formatDate } from '@/utils/date'

const MAX_GRANTABLE_DOCS = 100

type Props = {
  grant: AccessGrantNode
  onClose: () => void
}

export const AccessGrantDocumentsDialog = ({ grant, onClose }: Props) => {
  const grantedIds = useMemo(() => (grant.trustCenterDocs.edges ?? []).flatMap((edge) => (edge?.node ? [edge.node.id] : [])), [grant])
  // when and by whom each document was approved for the grant
  const approvals = useMemo(
    () =>
      new Map(
        (grant.accessGrantDocuments.edges ?? []).flatMap((edge) => {
          const row = edge?.node
          if (!row?.grantedAt) return []
          const approver = row.grantedByUser?.displayName ?? 'automatically'
          return [[row.trustCenterDocID, `approved ${formatDate(row.grantedAt)} ${row.grantedByUser ? 'by ' : ''}${approver}`] as const]
        }),
      ),
    [grant],
  )
  const [scope, setScope] = useState(grant.scope)
  const [selectedIds, setSelectedIds] = useState<string[]>(grantedIds)
  const { successNotification, errorNotification } = useNotification()
  const { mutateAsync: updateGrant, isPending } = useUpdateAccessGrant()
  const { docs, isSuccess: docsLoaded } = useGetTrustCenterDocs({
    where: { visibility: TrustCenterDocTrustCenterDocumentVisibility.PROTECTED },
    pagination: { page: 1, pageSize: MAX_GRANTABLE_DOCS, query: { first: MAX_GRANTABLE_DOCS } },
  })

  const grantableDocs = docs.flatMap((doc) => (doc ? [{ id: doc.id, title: doc.title ?? '', individualOnly: doc.approvalMethod === TrustCenterDocAccessGrantApprovalMethod.MANUAL }] : []))

  // documents the grant names that are no longer offered, listed so they can still be removed
  const staleDocs = docsLoaded
    ? (grant.trustCenterDocs.edges ?? []).flatMap((edge) => (edge?.node && !grantableDocs.some((doc) => doc.id === edge.node?.id) ? [{ id: edge.node.id, title: edge.node.title ?? '' }] : []))
    : []

  // a grant limited to selected documents with none selected would give no access while still showing as active
  const coversNothing = scope === AccessGrantAccessGrantScope.SELECTED && selectedIds.length === 0

  const toggle = (id: string) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((selected) => selected !== id) : [...prev, id]))

  const handleSave = async () => {
    const addTrustCenterDocIDs = selectedIds.filter((id) => !grantedIds.includes(id))
    const removeTrustCenterDocIDs = grantedIds.filter((id) => !selectedIds.includes(id))

    try {
      await updateGrant({
        updateAccessGrantId: grant.id,
        input: {
          ...(scope !== grant.scope ? { scope } : {}),
          ...(addTrustCenterDocIDs.length > 0 ? { addTrustCenterDocIDs } : {}),
          ...(removeTrustCenterDocIDs.length > 0 ? { removeTrustCenterDocIDs } : {}),
        },
      })
      successNotification({ title: 'Access Updated', description: `Document access for ${grant.email} has been updated.` })
      onClose()
    } catch (error) {
      errorNotification({ title: 'Update Failed', description: parseErrorMessage(error) })
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-145">
        <DialogHeader>
          <DialogTitle>Document access for {grant.email}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          <Label>Scope</Label>
          <Select value={scope} onValueChange={(value) => setScope(value as AccessGrantAccessGrantScope)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={AccessGrantAccessGrantScope.ALL}>All documents included in full access</SelectItem>
              <SelectItem value={AccessGrantAccessGrantScope.SELECTED}>Only the documents selected below</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <Label>Documents</Label>
          {docsLoaded && grantableDocs.length === 0 && staleDocs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No protected documents can be granted individually.</p>
          ) : (
            <div className="flex max-h-64 flex-col gap-2 overflow-y-auto rounded-md border p-3">
              {grantableDocs.map((doc) => (
                <label key={doc.id} className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={selectedIds.includes(doc.id)} onCheckedChange={() => toggle(doc.id)} />
                  <span>{doc.title}</span>
                  {doc.individualOnly && <span className="text-xs text-muted-foreground">not in full access</span>}
                  {approvals.has(doc.id) && <span className="ml-auto text-xs text-muted-foreground">{approvals.get(doc.id)}</span>}
                </label>
              ))}
              {staleDocs
                .filter((doc) => selectedIds.includes(doc.id))
                .map((doc) => (
                  <label key={doc.id} className="flex cursor-pointer items-center gap-2 text-sm">
                    <Checkbox checked onCheckedChange={() => toggle(doc.id)} />
                    <span>{doc.title}</span>
                    <span className="text-xs text-muted-foreground">can no longer be granted individually</span>
                  </label>
                ))}
            </div>
          )}
          {coversNothing && <p className="text-xs text-destructive">Select at least one document, or revoke the grant to remove access.</p>}
        </div>

        <DialogFooter className="mt-6 flex gap-2">
          <SaveButton type="button" onClick={handleSave} disabled={isPending || coversNothing} />
          <CancelButton onClick={onClose} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
