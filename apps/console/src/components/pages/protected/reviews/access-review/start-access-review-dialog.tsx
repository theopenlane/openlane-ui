'use client'

import React, { useId, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Users } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { ReviewReviewStatus } from '@repo/codegen/src/schema'
import ProviderIcon from '@/components/pages/protected/integrations/provider-icon'
import { accessReviewHref, accessReviewMetadata } from '@/components/pages/protected/reviews/common/access-review-target'
import { REVIEW_KIND_NAMES } from '@/components/pages/protected/reviews/common/review-kinds'
import { sessionReviewedByInput, sessionReviewerUserId } from '@/components/pages/protected/reviews/review-responsibility'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import { Link } from '@/components/shared/link/link'
import { SearchableItemSelect } from '@/components/shared/searchable-item-select/searchable-item-select'
import { useExclusiveAction } from '@/hooks/useExclusiveAction'
import { useNotification } from '@/hooks/useNotification'
import { REVIEW_KIND_ENUM, useGetCustomTypeEnums, useWritableEnumName } from '@/lib/graphql-hooks/custom-type-enum'
import { useDirectories } from '@/lib/graphql-hooks/directory-account'
import { useVendorOptions } from '@/lib/graphql-hooks/entity'
import { useCreateReview, useUpdateReview } from '@/lib/graphql-hooks/review'
import { providerForDefinitionID } from '@/lib/integrations/utils'
import { useIntegrationProviders } from '@/lib/query-hooks/integrations'
import { useHasObjectType } from '@/lib/subscription-plan/hooks/use-module-access'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { pluralizeWithCount } from '@/utils/strings'
import { defaultAccessReviewTitle } from './access-review-accounts'

type TStartAccessReviewDialogProps = {
  vendorId?: string
  onClose: () => void
}

export const StartAccessReviewDialog: React.FC<TStartAccessReviewDialogProps> = ({ vendorId, onClose }) => {
  const labelId = useId()
  const router = useRouter()
  const { data: session } = useSession()
  const { errorNotification, warningNotification } = useNotification()
  const [selectedName, setSelectedName] = useState<string | null>(null)
  const { pending, runExclusive } = useExclusiveAction<'start'>()
  const isCreating = pending !== null

  const { directories, isPending, isError } = useDirectories({ vendorId })
  const { data: providerData } = useIntegrationProviders()
  const hasVendors = useHasObjectType(ObjectTypes.ENTITY)
  const writableKindName = useWritableEnumName(REVIEW_KIND_ENUM)
  const { isSuccess: hasLoadedKinds, isError: hasKindsError } = useGetCustomTypeEnums({ where: REVIEW_KIND_ENUM })
  const { mutateAsync: createReview } = useCreateReview()
  const { mutateAsync: updateReview } = useUpdateReview()

  const directoryName = selectedName ?? (directories.length === 1 ? directories[0].name : null)
  const { vendorOptions, isFetching: isVendorLoading } = useVendorOptions({
    where: { hasIntegrationsWith: [{ hasDirectoryAccountsWith: [{ directoryName }] }] },
    enabled: hasVendors && !!directoryName,
  })
  const directoryVendorIds = directoryName && hasVendors && !isVendorLoading ? vendorOptions.map(({ value }) => value) : []
  const vendorIds = vendorId && !directoryVendorIds.includes(vendorId) ? [vendorId, ...directoryVendorIds] : directoryVendorIds

  const reviewKindName = writableKindName(REVIEW_KIND_NAMES.userAccess)
  const isEmpty = !isPending && !isError && directories.length === 0

  const linkVendors = async (reviewId: string) => {
    if (vendorIds.length === 0) return
    try {
      await updateReview({ updateReviewId: reviewId, input: { addEntityIDs: vendorIds } })
    } catch (error) {
      warningNotification({ title: 'Review started without a vendor link', description: parseErrorMessage(error) })
    }
  }

  const start = async () => {
    if (!directoryName || !reviewKindName) return
    const now = new Date()
    const userId = sessionReviewerUserId(session)
    try {
      const { createReview: created } = await createReview({
        input: {
          title: defaultAccessReviewTitle(directoryName, now),
          reviewKindName,
          source: directoryName,
          status: ReviewReviewStatus.IN_PROGRESS,
          reportedAt: now.toISOString(),
          ...sessionReviewedByInput(session),
          ...(userId ? { internalOwnerUserID: userId } : {}),
          metadata: accessReviewMetadata(directoryName),
        },
      })
      await linkVendors(created.review.id)
      onClose()
      router.push(accessReviewHref(created.review.id))
    } catch (error) {
      errorNotification({ title: 'Could not start the access review', description: parseErrorMessage(error) })
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !isCreating && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Start Access Review</DialogTitle>
          <DialogDescription>Go through the accounts in a directory and decide who keeps access.</DialogDescription>
        </DialogHeader>
        {isEmpty ? (
          <p className="text-sm">
            No directory accounts yet. <Link href="/automation/integrations">Connect an integration</Link> that syncs a directory, then start the review.
          </p>
        ) : (
          <div className="flex flex-col gap-1.5">
            <span id={labelId} className="text-sm">
              Directory
            </span>
            <SearchableItemSelect
              aria-labelledby={labelId}
              multiple={false}
              filterItems
              selectedIds={directoryName ? [directoryName] : []}
              onSelectedIdsChange={([id]) => setSelectedName(id ?? null)}
              items={directories.map((directory) => ({ id: directory.name, ...directory }))}
              isLoading={isPending}
              icon={({ sourceDefinitionID }) => {
                const provider = providerForDefinitionID(sourceDefinitionID, providerData?.providers ?? [])
                return provider ? <ProviderIcon providerName={provider.displayName} logoUrl={provider.logoUrl} className="size-4 object-contain" /> : <Users size={14} />
              }}
              placeholder="Select a directory"
              searchPlaceholder="Search directories"
              emptyMessage={isError ? 'Directories could not be loaded.' : 'No directories found.'}
              renderItemEnd={({ accountCount }) => <span className="text-xs text-muted-foreground">{pluralizeWithCount(accountCount, 'account')}</span>}
            />
            {hasKindsError && <p className="text-sm text-muted-foreground">Review categories could not be loaded. Close this and try again.</p>}
            {hasLoadedKinds && !reviewKindName && (
              <p className="text-sm text-muted-foreground">An organization admin needs to add the &quot;{REVIEW_KIND_NAMES.userAccess}&quot; review category first.</p>
            )}
          </div>
        )}
        <DialogFooter>
          <CancelButton onClick={onClose} disabled={isCreating} />
          <Button
            type="button"
            disabled={!directoryName || !reviewKindName || !hasLoadedKinds || isCreating || (hasVendors && isVendorLoading)}
            loading={isCreating}
            onClick={() => void runExclusive('start', start)}
          >
            Start Review
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
