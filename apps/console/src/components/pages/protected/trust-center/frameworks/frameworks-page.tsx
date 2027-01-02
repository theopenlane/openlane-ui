'use client'

import React, { useState, useMemo, useEffect, use, useCallback } from 'react'
import { Button } from '@theopenlane/ui/button'
import { Loading } from '@/components/shared/loading/loading'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { useCreateBulkTrustCenterCompliance, useDeleteBulkTrustCenterCompliance, useGetTrustCenterCompliances, useUpdateTrustCenterCompliance } from '@/lib/graphql-hooks/trust-center-compliance'
import { Badge } from '@theopenlane/ui/badge'
import { useDeleteStandard, useGetAllStandardsInfinite, useGetRecommendedStandards, type StandardNode } from '@/lib/graphql-hooks/standard'
import { organizationStandardsWhere } from '@/constants/standards'
import { Card, CardContent } from '@theopenlane/ui/cardpanel'
import { Switch } from '@theopenlane/ui/switch'
import InfiniteScroll from '@theopenlane/ui/infinite-scroll'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { CARD_DEFAULT_PAGINATION } from '@/constants/pagination'
import { StandardsIconMapper } from '@/components/shared/standards-icon-mapper/standards-icon-mapper'
import { BookUp2, PencilIcon, SquarePlus, Trash2 } from 'lucide-react'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { getBulkActionFailureDescription } from '@/components/shared/crud-base/bulk-action-feedback'
import { StandardDialog } from './create-framework-dialog/create-framework-dialog'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { Label } from '@theopenlane/ui/label'
import { useGetTrustCenter } from '@/lib/graphql-hooks/trust-center'
import { useAccountRoles } from '@/lib/query-hooks/permissions'
import { canEdit, hasPermission } from '@/lib/authz/utils'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { type StandardWhereInput } from '@repo/codegen/src/schema'
import { mergeWhere } from '@/lib/merge-where'
import { useNavigationGuard } from 'nextjs-nav-guard'
import CancelDialog from '@/components/shared/cancel-dialog/cancel-dialog'
import { useOrganization } from '@/hooks/useOrganization'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@theopenlane/ui/tooltip'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useSession } from 'next-auth/react'
import { entityActionAnchor } from '@/components/shared/element-anchor/element-anchor'
import { DATE_ONLY_LENGTH, formatDateOnly } from '@/utils/date'
import { DateInput } from '../shared/date-input'

export default function FrameworksPage() {
  const { successNotification, errorNotification } = useNotification()
  const { setCrumbs } = use(BreadcrumbContext)
  const { currentOrgId } = useOrganization()
  const { data: session, status: sessionStatus } = useSession()

  const [cardPagination, setCardPagination] = useState<TPagination>(CARD_DEFAULT_PAGINATION)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [standardToDelete, setStandardToDelete] = useState<string | null>(null)
  const [draftData, setDraftData] = useState<{ standardID: string; value: boolean }[]>([])
  const [draftDates, setDraftDates] = useState<Record<string, string>>({})
  const [isChecked, setIsChecked] = useState(false)

  const { mutateAsync: deleteStandard } = useDeleteStandard()
  const { data: trustCenterData } = useGetTrustCenter()
  const trustCenterID = trustCenterData?.trustCenters?.edges?.[0]?.node?.id ?? ''
  const { data: tcPermission } = useAccountRoles(ObjectTypes.TRUST_CENTER, trustCenterID)
  const canEditTc = canEdit(tcPermission?.roles, session)
  const canEditCompliance = hasPermission(tcPermission?.roles, AccessEnum.CanEditTrustCenterCompliance, session)

  const { compliances, isError: compliancesError, isFetched: compliancesFetched } = useGetTrustCenterCompliances()
  const baseWhere: StandardWhereInput | undefined = isChecked ? { hasTrustCenterCompliancesWith: [{ trustCenterID }] } : undefined

  const sessionResolved = sessionStatus !== 'loading'

  const { standards: recommendedStandards, isFetched: recommendedFetched } = useGetRecommendedStandards({
    where: mergeWhere<StandardWhereInput>([baseWhere, organizationStandardsWhere(currentOrgId)]),
    enabled: !!currentOrgId,
  })

  const recommendedStandardsIDs = useMemo(() => recommendedStandards.map((s) => s.id), [recommendedStandards])

  const where = mergeWhere<StandardWhereInput>([baseWhere, recommendedStandardsIDs.length ? { idNotIn: recommendedStandardsIDs } : undefined])

  const {
    standards,
    isError: standardsError,
    isFetched: standardsFetched,
    paginationMeta,
    fetchNextPage,
  } = useGetAllStandardsInfinite({
    where,
    pageSize: cardPagination.pageSize,
    enabled: sessionResolved && (!currentOrgId || recommendedFetched),
  })

  const initialLoading = !compliancesFetched || !standardsFetched
  const hasError = standardsError || compliancesError

  const { mutateAsync: createBulkCompliance, isPending: isCreatingBulk } = useCreateBulkTrustCenterCompliance()
  const { mutateAsync: deleteBulkCompliance, isPending: isDeletingBulk } = useDeleteBulkTrustCenterCompliance()
  const { mutateAsync: updateCompliance, isPending: isUpdatingCompliance } = useUpdateTrustCenterCompliance()

  const isDirty = useMemo(() => !!draftData.length || Object.keys(draftDates).length > 0, [draftData, draftDates])

  const publishDisabled = !isDirty || isCreatingBulk || isDeletingBulk || isUpdatingCompliance

  const complianceMap = useMemo(() => {
    const map = new Map<string, string>()
    compliances?.forEach((c) => {
      if (c?.standard?.id && c?.id) {
        map.set(c.standard.id, c.id)
      }
    })
    return map
  }, [compliances])

  const dateAttainedMap = useMemo(() => {
    const map = new Map<string, string>()
    compliances?.forEach((c) => {
      if (c?.standard?.id && c?.dateAttained) {
        map.set(c.standard.id, c.dateAttained.slice(0, DATE_ONLY_LENGTH))
      }
    })
    return map
  }, [compliances])

  const handleDateAttainedChange = useCallback(
    (standardID: string, value: string) => {
      setDraftDates((prev) => {
        const { [standardID]: _replaced, ...rest } = prev
        return value === (dateAttainedMap.get(standardID) ?? '') ? rest : { ...rest, [standardID]: value }
      })
    },
    [dateAttainedMap],
  )

  const handleToggle = useCallback(
    (standardID: string, checked: boolean) => {
      const isAlreadyAdded = draftData.find((data) => data.standardID === standardID)
      if (isAlreadyAdded) {
        if (isAlreadyAdded.value) setDraftDates(({ [standardID]: _dropped, ...rest }) => rest)
        return setDraftData((prev) => prev.filter((d) => d.standardID !== standardID))
      }
      setDraftData((prev) => [...prev, { standardID, value: checked }])
    },
    [draftData],
  )

  const handlePublish = useCallback(async () => {
    const createStandardIDs: string[] = []
    const deleteComplianceIDs: string[] = []
    const publishedDraftIDs = new Set<string>()
    const publishedDateIDs = new Set<string>()

    const dropPublishedDrafts = () => {
      setDraftData((prev) => prev.filter(({ standardID }) => !publishedDraftIDs.has(standardID)))
      setDraftDates((prev) => Object.fromEntries(Object.entries(prev).filter(([standardID]) => !publishedDateIDs.has(standardID))))
    }

    try {
      draftData.forEach(({ standardID, value }) => {
        if (value) {
          createStandardIDs.push(standardID)
          return
        }

        const complianceID = complianceMap.get(standardID)
        if (complianceID) {
          deleteComplianceIDs.push(complianceID)
        }
      })

      if (createStandardIDs.length) {
        await createBulkCompliance({
          input: createStandardIDs.map((standardID) => ({
            standardID,
            trustCenterID,
            dateAttained: draftDates[standardID] || undefined,
          })),
        })
        createStandardIDs.forEach((standardID) => {
          publishedDraftIDs.add(standardID)
          publishedDateIDs.add(standardID)
        })
      }

      const deletedComplianceIDs = new Set(deleteComplianceIDs)
      for (const [standardID, dateAttained] of Object.entries(draftDates)) {
        const complianceID = complianceMap.get(standardID)
        if (!complianceID || deletedComplianceIDs.has(complianceID)) continue

        await updateCompliance({ updateTrustCenterComplianceId: complianceID, input: dateAttained ? { dateAttained } : { clearDateAttained: true } })
        publishedDateIDs.add(standardID)
      }

      if (deleteComplianceIDs.length) {
        const result = await deleteBulkCompliance({ ids: deleteComplianceIDs })

        if (result.deleteBulkTrustCenterCompliance.notDeletedIDs.length > 0 || result.deleteBulkTrustCenterCompliance.error) {
          dropPublishedDrafts()
          const failedCount = result.deleteBulkTrustCenterCompliance.notDeletedIDs.length

          errorNotification({
            title: 'Error publishing',
            description: getBulkActionFailureDescription({ failedCount, singular: 'framework', fallback: result.deleteBulkTrustCenterCompliance.error ?? 'Some frameworks were not updated.' }),
          })
          return
        }
      }

      successNotification({
        title: 'Published',
        description: 'Framework selections have been published.',
      })
      setTimeout(() => {
        setDraftData([])
        setDraftDates({})
      }, 100)
    } catch (err) {
      dropPublishedDrafts()
      errorNotification({
        title: 'Error publishing',
        description: parseErrorMessage(err),
      })
    }
  }, [draftData, draftDates, complianceMap, createBulkCompliance, deleteBulkCompliance, updateCompliance, trustCenterID, successNotification, errorNotification])

  const handlePaginationChange = (pagination: TPagination) => {
    setCardPagination(pagination)
  }

  useEffect(() => {
    if (cardPagination.page === 1) return
    if (!paginationMeta.pageInfo?.hasNextPage) return
    fetchNextPage()
  }, [cardPagination.page, fetchNextPage, paginationMeta.pageInfo?.hasNextPage])

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Trust Center', href: '/trust-center/overview' },
      { label: 'Frameworks', href: '/trust-center/frameworks' },
    ])
  }, [setCrumbs])

  const resetPagination = () => {
    setCardPagination({ ...CARD_DEFAULT_PAGINATION })
  }

  const handleDelete = async () => {
    if (!standardToDelete) return
    try {
      resetPagination()
      await deleteStandard({ deleteStandardId: standardToDelete })
      successNotification({ title: 'Standard Deleted', description: 'The standard has been removed.' })
      setDeleteDialogOpen(false)
    } catch (err) {
      errorNotification({ title: 'Error deleting standard', description: parseErrorMessage(err) })
    }
  }

  const renderStandardCard = (standard: StandardNode, isRecommended: boolean) => {
    const complianceID = complianceMap.get(standard.id)
    const defaultIsAssociated = !!complianceID
    const isAssociated = draftData.find((data) => data.standardID === standard.id)?.value ?? defaultIsAssociated
    const dateAttained = draftDates[standard.id] ?? dateAttainedMap.get(standard.id) ?? ''
    const canEditDateAttained = canEditCompliance || canEditTc

    return (
      <Card key={standard.id} className="transition p-6">
        <div className="flex flex-row items-center p-0 ">
          <div className="flex gap-3 items-center">
            <StandardsIconMapper height={32} width={32} shortName={standard.shortName ?? ''} logoFileId={standard.logoFileID} isCustom={!standard.systemOwned} />

            <p id={`framework-name-${standard.id}`} className="text-base">
              {standard.shortName}
            </p>

            <div className="flex gap-2 items-center">
              {isRecommended && <Badge variant="green">Recommended</Badge>}

              {!standard.systemOwned && (
                <>
                  <Badge variant="blue">Custom</Badge>
                  {canEditTc && (
                    <StandardDialog
                      resetPagination={resetPagination}
                      trigger={
                        <button type="button" aria-label={`Edit ${standard.shortName ?? 'framework'}`}>
                          <PencilIcon aria-hidden size={16} className="text-muted-foreground" />
                        </button>
                      }
                      standard={standard}
                    />
                  )}
                  {canEditTc && (
                    <TooltipProvider>
                      <Tooltip delayDuration={0}>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            aria-label={`Delete ${standard.shortName ?? 'framework'}`}
                            disabled={defaultIsAssociated}
                            className="disabled:opacity-50 disabled:cursor-not-allowed"
                            onClick={() => {
                              setStandardToDelete(standard.id)
                              setDeleteDialogOpen(true)
                            }}
                          >
                            <Trash2 aria-hidden size={16} className="text-muted-foreground" />
                          </button>
                        </TooltipTrigger>
                        {defaultIsAssociated && (
                          <TooltipContent side="top">
                            <p className="max-w-62.5 text-xs">You must remove this and publish the trust center before you can delete the custom framework.</p>
                          </TooltipContent>
                        )}
                      </Tooltip>
                    </TooltipProvider>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <CardContent className="flex p-0 gap-6 justify-between h-16">
          <p className="text-sm text-muted-foreground line-clamp-3">{standard.description || 'No description provided'}</p>

          <div role="presentation" className="flex" onClick={(e) => e.stopPropagation()}>
            <div className="flex gap-3">
              <Switch
                aria-label={`Show ${standard.shortName ?? 'framework'} on the Trust Center`}
                disabled={!canEditCompliance && !canEditTc}
                checked={isAssociated}
                onCheckedChange={(checked) => handleToggle(standard.id, checked)}
              />
            </div>
          </div>
        </CardContent>

        {isAssociated && (canEditDateAttained || dateAttained) && (
          <div className="mt-4 flex items-center gap-3">
            <Label className="text-sm" id={`date-attained-${standard.id}-label`} htmlFor={canEditDateAttained ? `date-attained-${standard.id}` : undefined}>
              Date attained
            </Label>
            {canEditDateAttained ? (
              <div className="w-48">
                <DateInput
                  id={`date-attained-${standard.id}`}
                  labelId={`framework-name-${standard.id} date-attained-${standard.id}-label`}
                  name={`date-attained-${standard.id}`}
                  value={dateAttained}
                  onChange={(value) => handleDateAttainedChange(standard.id, value)}
                />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{formatDateOnly(dateAttained)}</p>
            )}
          </div>
        )}
      </Card>
    )
  }

  const navGuard = useNavigationGuard({ enabled: isDirty })

  if (initialLoading) return <Loading />

  if (hasError) {
    return (
      <div className="p-4">
        <p className="text-red-500">Error loading frameworks.</p>
      </div>
    )
  }

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-6">
        <div className="flex flex-col mr-6">
          <h2 className="text-2xl font-semibold">Frameworks</h2>
          <p className="text-sm text-muted-foreground mt-2">
            Only enable frameworks your organization has completed through an audit or certification. Enabled frameworks are displayed publicly in your Trust Center.
          </p>
        </div>

        <div className="flex items-center shrink-0 gap-6 ">
          <div className="gap-2 flex items-center">
            <Switch
              id="hide-unselected"
              checked={isChecked}
              onCheckedChange={(checked) => {
                setIsChecked(checked)
                resetPagination()
              }}
            />
            <Label className="text-sm" htmlFor="hide-unselected">
              Hide unselected
            </Label>
          </div>

          <div className="flex gap-2">
            {canEditTc && (
              <Button icon={<BookUp2 />} iconPosition="left" variant="secondary" disabled={publishDisabled} onClick={handlePublish}>
                Publish
              </Button>
            )}

            {canEditTc && (
              <StandardDialog
                resetPagination={resetPagination}
                trigger={
                  <Button icon={<SquarePlus />} iconPosition="left" {...entityActionAnchor(ObjectTypes.STANDARD, 'create')}>
                    Add Custom Framework
                  </Button>
                }
              />
            )}
          </div>
        </div>
      </div>

      <InfiniteScroll pageSize={cardPagination.pageSize} pagination={cardPagination} onPaginationChange={handlePaginationChange} paginationMeta={paginationMeta} key="standards-card">
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          {recommendedStandards.map((standard) => renderStandardCard(standard, true))}
          {standards.map((standard) => renderStandardCard(standard, false))}
        </div>
      </InfiniteScroll>

      <ConfirmationDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
        title="Delete Standard"
        description="This action cannot be undone."
        confirmationText="Delete"
        confirmationTextVariant="destructive"
      />
      <CancelDialog isOpen={navGuard.active} onConfirm={navGuard.accept} onCancel={navGuard.reject} />
    </div>
  )
}
