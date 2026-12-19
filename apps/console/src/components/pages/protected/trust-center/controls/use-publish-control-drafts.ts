import { ControlControlImplementationStatus, ControlTrustCenterControlVisibility, type UpdateBulkControlMutation, type UpdateControlInput } from '@repo/codegen/src/schema'
import { usePublishTrustCenterControls, type TSaveTrustCenterControlFailure, type TSaveTrustCenterControlItem } from '@/lib/graphql-hooks/trust-center-control'
import { getBulkUpdateErrorDescription, getBulkUpdateOutcome } from '@/components/shared/crud-base/bulk-action-feedback'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { toTagsInput, type TTrustCenterControlRow } from './trust-center-control-rows'

export const PUBLISHED_INPUT: UpdateControlInput = {
  trustCenterVisibility: ControlTrustCenterControlVisibility.PUBLICLY_VISIBLE,
  implementationStatus: ControlControlImplementationStatus.IMPLEMENTED,
}

const UNPUBLISHED_INPUT: UpdateControlInput = { trustCenterVisibility: ControlTrustCenterControlVisibility.NOT_VISIBLE }

type TPublishOutcome = { failedKeys: string[]; error?: string }

const toCustomPublishItem = (row: TTrustCenterControlRow): TSaveTrustCenterControlItem[] => {
  const input: UpdateControlInput = { ...PUBLISHED_INPUT, description: row.description, ...(row.source && { clearSubcategory: true, ...toTagsInput(row.mappings) }) }
  if (row.trustCenterControlId) return [{ key: row.key, trustCenterControlId: row.trustCenterControlId, input }]
  return row.source ? [{ key: row.key, sourceControlId: row.source.id, input }] : []
}

const toUpdateOutcome = (rows: TTrustCenterControlRow[], result: PromiseSettledResult<UpdateBulkControlMutation>): TPublishOutcome => {
  if (result.status === 'rejected') return { failedKeys: rows.map((row) => row.key), error: parseErrorMessage(result.reason) }
  const { updatedIDs, error } = result.value.updateBulkControl
  const updated = new Set(updatedIDs ?? [])
  const failedKeys = rows.filter((row) => !row.trustCenterControlId || !updated.has(row.trustCenterControlId)).map((row) => row.key)
  return { failedKeys, error: failedKeys.length > 0 ? getBulkUpdateErrorDescription(error) : undefined }
}

const toItemsOutcome = (failures: TSaveTrustCenterControlFailure[]): TPublishOutcome => ({
  failedKeys: failures.map(({ key }) => key),
  error: failures[0] && parseErrorMessage(failures[0].error),
})

export const usePublishControlDrafts = () => {
  const { successNotification, warningNotification, errorNotification } = useNotification()
  const { mutateAsync: publishControls } = usePublishTrustCenterControls()

  const publish = async (rows: TTrustCenterControlRow[]): Promise<string[]> => {
    const customAdds = rows.filter((row) => !row.isPublished && !row.isCatalog)
    const updates = [
      { rows: rows.filter((row) => !row.isPublished && row.isCatalog), input: PUBLISHED_INPUT },
      { rows: rows.filter((row) => row.isPublished), input: UNPUBLISHED_INPUT },
    ].filter((update) => update.rows.length > 0)

    const { updateResults, itemFailures } = await publishControls({
      updates: updates.map((update) => ({ ids: update.rows.flatMap((row) => row.trustCenterControlId ?? []), input: update.input })),
      items: customAdds.flatMap(toCustomPublishItem),
    })
    const outcomes = [...updateResults.map((result, index) => toUpdateOutcome(updates[index].rows, result)), toItemsOutcome(itemFailures)]
    const failedKeys = outcomes.flatMap((outcome) => outcome.failedKeys)

    if (failedKeys.length === 0) {
      successNotification({ title: 'Published', description: 'Trust center control selections have been published.' })
      return []
    }

    const outcome = getBulkUpdateOutcome({ requestedCount: rows.length, notUpdatedIDs: failedKeys, singular: 'control' })
    const notify = outcome.status === 'partial' ? warningNotification : errorNotification
    notify({ title: outcome.title, description: outcomes.find(({ error }) => error)?.error ?? outcome.description })
    return failedKeys
  }

  return { publish }
}
