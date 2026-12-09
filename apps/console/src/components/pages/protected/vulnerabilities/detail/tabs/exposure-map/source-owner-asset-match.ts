import { type AssetWhereInput, type GetAssetOptionsQuery } from '@repo/codegen/src/schema'
import { exposureAssetLabel } from '../../../../exposure/detail/exposure-asset-label'

export type TSuggestedAsset = NonNullable<NonNullable<NonNullable<GetAssetOptionsQuery['assets']['edges']>[number]>['node']>

export type TAssetSuggestion = { kind: 'match'; asset: TSuggestedAsset; sameName: boolean } | { kind: 'ambiguous'; count: number }

type TOwnerMatchable = Pick<TSuggestedAsset, 'name'> & { sourceIdentifier?: string | null }

export const normalizeSourceOwner = (value?: string | null) => value?.trim().toLowerCase() ?? ''

export const distinctSourceOwners = (owners: (string | null | undefined)[]): string[] => {
  const byKey = new Map<string, string>()
  owners.forEach((owner) => {
    const trimmed = owner?.trim()
    if (trimmed && !byKey.has(trimmed.toLowerCase())) byKey.set(trimmed.toLowerCase(), trimmed)
  })
  return [...byKey.values()].sort()
}

export const sourceOwnerAssetWhere = (owners: string[]): AssetWhereInput => ({
  or: owners.flatMap((owner) => [{ nameEqualFold: owner }, { sourceIdentifierEqualFold: owner }]),
})

const ownerMatchTiers = <T extends TOwnerMatchable>(owner: string, candidates: T[]): [T[], T[]] => {
  const key = normalizeSourceOwner(owner)
  const bySourceIdentifier = candidates.filter((asset) => normalizeSourceOwner(asset.sourceIdentifier) === key)
  const byNameOnly = candidates.filter((asset) => normalizeSourceOwner(asset.name) === key && !bySourceIdentifier.includes(asset))
  return [bySourceIdentifier, byNameOnly]
}

export const rankOwnerMatches = <T extends TOwnerMatchable>(owner: string, candidates: T[]): T[] => ownerMatchTiers(owner, candidates).flat()

export const suggestAssetForOwner = (owner: string, candidates: TSuggestedAsset[]): TAssetSuggestion | null => {
  const [bySourceIdentifier, byNameOnly] = ownerMatchTiers(owner, candidates)
  const best = bySourceIdentifier.length ? bySourceIdentifier : byNameOnly
  if (best.length === 0) return null
  if (best.length > 1) return { kind: 'ambiguous', count: best.length }
  const [asset] = best
  return { kind: 'match', asset, sameName: normalizeSourceOwner(exposureAssetLabel(asset)) === normalizeSourceOwner(owner) }
}
