'use client'

import { useSearchParams, useRouter } from 'next/navigation'
import { Sheet, SheetContent } from '@theopenlane/ui/sheet'
import { useGetControlById, useGetControlSubcontrols } from '@/lib/graphql-hooks/control'
import { useNotification } from '@/hooks/useNotification'
import ControlChip from '../controls/map-controls/shared/control-chip'
import { useGetAllMappedControlsGrouped } from '@/lib/graphql-hooks/mapped-control'
import { type GroupedControls, type RelatedNode } from '../controls/shared/related-node'
import { RelatedControlChip } from '../controls/shared/related-control-chip'
import AccordionInfo from './control-details-accordion-info'
import { MappedControlMappingSource, type MappedControlWhereInput } from '@repo/codegen/src/schema'
import { controlIconsMap } from '@/components/shared/enum-mapper/control-enum'
import { useGetCustomTypeEnums } from '@/lib/graphql-hooks/custom-type-enum'
import { CustomTypeEnumValue } from '@/components/shared/custom-type-enum-chip/custom-type-enum-chip'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { objectToSnakeCase } from '@/utils/strings'
import { copyLinkMenuAction, SlideoutHeader } from '@/components/shared/crud-base/slideout-header'
import { SanitizedHtml } from '@/components/shared/sanitized-html/sanitized-html'
import { SkeletonRows } from '@/components/shared/skeleton/skeleton-rows'

const ControlDetailsSheet = () => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { errorNotification, successNotification } = useNotification()

  const controlId = searchParams.get('controlId')
  const open = Boolean(controlId)

  const { data } = useGetControlById(controlId)
  const { data: subcontrolsData, isLoading: isSubcontrolsLoading } = useGetControlSubcontrols(controlId)
  const subcontrolEdges = subcontrolsData?.control.subcontrols.edges

  const where: MappedControlWhereInput = {
    and: [{ source: MappedControlMappingSource.SUGGESTED }, { or: [{ hasFromControlsWith: [{ id: controlId }] }, { hasToControlsWith: [{ id: controlId }] }] }],
  }

  const { mappedControlEdges } = useGetAllMappedControlsGrouped({ where, enabled: !!controlId, pageSize: 100 })

  const { enumOptions } = useGetCustomTypeEnums({
    where: {
      objectType: objectToSnakeCase(ObjectTypes.CONTROL),
      field: 'kind',
    },
  })

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      const newParams = new URLSearchParams(searchParams.toString())
      newParams.delete('controlId')
      router.replace(`?${newParams.toString()}`, { scroll: false })
    }
  }

  const handleCopyLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?controlId=${controlId}`
    navigator.clipboard
      .writeText(url)
      .then(() => {
        successNotification({
          title: 'Link copied to clipboard',
        })
      })
      .catch(() => {
        errorNotification({
          title: 'Failed to copy link',
        })
      })
  }

  const grouped: GroupedControls = {}

  mappedControlEdges.forEach((edge) => {
    const node = edge?.node
    if (!node) return

    const currentId = controlId

    const isFromControl = node?.fromControls?.edges?.some((e) => e?.node?.id === currentId)
    const isFromSub = node?.fromSubcontrols?.edges?.some((e) => e?.node?.id === currentId)
    const isToControl = node?.toControls?.edges?.some((e) => e?.node?.id === currentId)
    const isToSub = node?.toSubcontrols?.edges?.some((e) => e?.node?.id === currentId)

    const oppositeNodes: RelatedNode[] = []

    if (isFromControl || isFromSub) {
      oppositeNodes.push(
        ...(node?.toControls?.edges
          ?.map((e) =>
            e?.node
              ? {
                  type: ObjectTypes.CONTROL,
                  id: e.node.id,
                  refCode: e.node.refCode,
                  referenceFramework: e.node.referenceFramework,
                  mappingType: node.mappingType,
                  relation: node.relation,
                  source: node.source,
                }
              : null,
          )
          .filter(Boolean) as typeof oppositeNodes),
        ...(node?.toSubcontrols?.edges
          ?.map((e) =>
            e?.node
              ? {
                  type: ObjectTypes.SUBCONTROL,
                  id: e.node.id,
                  refCode: e.node.refCode,
                  referenceFramework: e.node.referenceFramework,
                  controlId: e.node.controlID,
                  mappingType: node.mappingType,
                  relation: node.relation,
                  source: node.source,
                }
              : null,
          )
          .filter(Boolean) as typeof oppositeNodes),
      )
    } else if (isToControl || isToSub) {
      oppositeNodes.push(
        ...(node?.fromControls?.edges
          ?.map((e) =>
            e?.node
              ? {
                  type: ObjectTypes.CONTROL,
                  id: e.node.id,
                  refCode: e.node.refCode,
                  referenceFramework: e.node.referenceFramework,
                  mappingType: node.mappingType,
                  relation: node.relation,
                  source: node.source,
                }
              : null,
          )
          .filter(Boolean) as typeof oppositeNodes),
        ...(node?.fromSubcontrols?.edges
          ?.map((e) =>
            e?.node
              ? {
                  type: ObjectTypes.SUBCONTROL,
                  id: e.node.id,
                  refCode: e.node.refCode,
                  referenceFramework: e.node.referenceFramework,
                  controlId: e.node.controlID,
                  mappingType: node.mappingType,
                  relation: node.relation,
                  source: node.source,
                }
              : null,
          )
          .filter(Boolean) as typeof oppositeNodes),
      )
    }

    oppositeNodes.forEach((n) => {
      const key = n.referenceFramework || 'CUSTOM'
      if (!grouped[key]) grouped[key] = []
      if (!grouped[key].some((existing) => existing.refCode === n.refCode)) {
        grouped[key].push(n)
      }
    })
  })

  const controlHeading = data?.control.title ? `${data.control.refCode} ${data.control.title}` : (data?.control.refCode ?? 'Control')

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="right"
        className="flex flex-col"
        header={<SlideoutHeader title={controlHeading} onClose={() => handleOpenChange(false)} menuActions={[copyLinkMenuAction(handleCopyLink)]} />}
      >
        <div className="flex flex-col gap-8">
          {data?.control.description && <SanitizedHtml className="mt-5 rich-text pl-0!" value={data.control.description} />}

          <div className="flex flex-col gap-2.5">
            <h2 className="mb-1.5 text-lg font-medium">Properties</h2>
            <Property label="Framework" value={data?.control.referenceFramework} />
            <Property label="Category" value={data?.control.category} />
            <Property label="Subcategory" value={data?.control.subcategory} />
            <Property label="Mapped categories" value={data?.control?.mappedCategories?.join(', ')} />
            <Property label="Type" value={<CustomTypeEnumValue value={data?.control.controlKindName ?? ''} options={enumOptions} placeholder="-" />} />
          </div>
          <div className="flex flex-col gap-1.5">
            <h2 className="mb-1.5 text-lg font-medium">Subcontrols</h2>
            {isSubcontrolsLoading ? (
              <SkeletonRows count={1} height={24} className="max-w-[220px]" />
            ) : subcontrolEdges?.length ? (
              <div className="flex gap-2 flex-wrap">
                {subcontrolEdges.map((edge) => {
                  if (!edge?.node) {
                    return null
                  }
                  return <ControlChip key={edge?.node?.id} control={edge?.node} hideStandard disableHref />
                })}
              </div>
            ) : (
              <div className="text-sm italic text-muted-foreground">No available subcontrols.</div>
            )}
          </div>

          <div>
            <h2 className="mb-5 text-lg font-medium">Related Controls</h2>

            {Object.keys(grouped).length ? (
              Object.entries(grouped).map(([framework, nodes], index, array) => (
                <div key={framework} className={`mb-2 flex gap-5 items-center pb-2 ${index < array.length - 1 ? 'border-b' : ''}`}>
                  <h3 className="font-semibold min-w-24 text-text-informational text-xs">{framework}</h3>
                  <div className="flex gap-2.5 flex-wrap">
                    {nodes.map((node) => {
                      return <RelatedControlChip key={node.id} refCode={node.refCode} mappingType={node.mappingType} relation={node.relation} source={node.source} />
                    })}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-sm italic text-muted-foreground">No related controls found.</div>
            )}
          </div>

          <div>
            <AccordionInfo
              implementationGuidance={data?.control.implementationGuidance}
              testingProcedures={data?.control.testingProcedures}
              exampleEvidence={data?.control.exampleEvidence}
              controlQuestions={data?.control.controlQuestions}
              assessmentMethods={data?.control.assessmentMethods}
              assessmentObjectives={data?.control.assessmentObjectives}
            />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

export default ControlDetailsSheet

const Property = ({ label, value }: { label: string; value?: React.ReactNode }) => (
  <div className="grid grid-cols-[170px_1fr] items-start gap-x-3">
    <div className="flex items-start gap-2">
      <div className="pt-0.5">{controlIconsMap[label]}</div>
      <div className="text-sm">{label}</div>
    </div>
    <div className="text-sm whitespace-pre-line capitalize">{value || '-'}</div>
  </div>
)
