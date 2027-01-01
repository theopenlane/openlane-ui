import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { ObjectAssociationNodeEnum, type TBaseAssociatedNode, type TEdgeNode, type TLinkedProgram } from '@/components/shared/object-association/types/object-association-types.ts'
import { type TAssociationMutationKey, type TAssociationUpdateInput, type TObjectAssociationMap } from '@/components/shared/object-association/types/TObjectAssociationMap.ts'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import type { AssociationsData, AssociationsRoot } from '@/components/shared/object-association/association-section'
import { getObjectDisplayName } from '@/utils/object-display-name'

export const getEdgeNodes = <T>(edges: TEdgeNode<T>[] | null | undefined): T[] => (edges ?? []).flatMap((edge) => (edge?.node ? [edge.node] : []))

export const getEdgeValues = <T extends Record<string, unknown>, K extends keyof T>(edges: TEdgeNode<T>[] | null | undefined, key: K): Array<NonNullable<T[K]>> =>
  getEdgeNodes(edges)
    .map((node) => node[key])
    .filter((value): value is NonNullable<T[K]> => value !== null && value !== undefined)

export const getEdgeIds = (edges: TEdgeNode<{ id?: string | null }>[] | null | undefined): string[] => getEdgeValues(edges, 'id') as string[]

type TLinkedProgramNode = { id: string; name: string; displayID?: string | null }

export const toLinkedProgram = ({ id, name, displayID }: TLinkedProgramNode): TLinkedProgram => ({ id, name: name || displayID || id })

export const getLinkedPrograms = (edges: TEdgeNode<TLinkedProgramNode>[] | null | undefined): TLinkedProgram[] => getEdgeNodes(edges).map(toLinkedProgram)

export type TAssociationDisplayModel = {
  name: string
  typeLabel: string
  showType: boolean
  detailLabel: string
  detailContent: string
  detailContentIsRichText: boolean
}

type TAssociationDisplayConfig = {
  getTypeLabel?: (node: TBaseAssociatedNode) => string
  getDetailLabel?: () => string
  getDetailContent?: (node: TBaseAssociatedNode) => string
  getDetailContentIsRichText?: (node: TBaseAssociatedNode) => boolean
}

export const getAssociationDescription = (node: Pick<TBaseAssociatedNode, 'summary' | 'details' | 'description' | 'desiredOutcome'>): string =>
  node.summary || node.details || node.description || node.desiredOutcome || ''

const DEFAULT_ASSOCIATION_DISPLAY_CONFIG: TAssociationDisplayConfig = {
  getDetailLabel: () => 'Description',
  getDetailContent: (node) => getAssociationDescription(node) || 'No description available',
  getDetailContentIsRichText: (node) => !!getAssociationDescription(node),
}

const IDENTITY_HOLDER_DISPLAY_CONFIG: TAssociationDisplayConfig = {
  getTypeLabel: (node) => getEnumLabel(node.identityHolderType ?? '') || '—',
  getDetailLabel: () => 'Title',
  getDetailContent: (node) => node.title || 'No title available',
  getDetailContentIsRichText: () => false,
}

const ASSOCIATION_DISPLAY_CONFIG: Record<string, TAssociationDisplayConfig> = {
  [ObjectAssociationNodeEnum.IDENTITY_HOLDER]: IDENTITY_HOLDER_DISPLAY_CONFIG,
  [ObjectTypes.IDENTITY_HOLDER]: IDENTITY_HOLDER_DISPLAY_CONFIG,
}

const getAssociationDisplayConfig = (node: Pick<TBaseAssociatedNode, '__typename'>, associationKind?: string): TAssociationDisplayConfig => {
  if (associationKind && ASSOCIATION_DISPLAY_CONFIG[associationKind]) {
    return ASSOCIATION_DISPLAY_CONFIG[associationKind]
  }

  if (node.__typename && ASSOCIATION_DISPLAY_CONFIG[node.__typename]) {
    return ASSOCIATION_DISPLAY_CONFIG[node.__typename]
  }

  return DEFAULT_ASSOCIATION_DISPLAY_CONFIG
}

export const getAssociationDisplayModel = (node: TBaseAssociatedNode, associationKind?: string): TAssociationDisplayModel => {
  const config = getAssociationDisplayConfig(node, associationKind)
  const typeLabel = config.getTypeLabel?.(node) || ''

  return {
    name: getObjectDisplayName(node),
    typeLabel,
    showType: !!typeLabel,
    detailLabel: config.getDetailLabel?.() || DEFAULT_ASSOCIATION_DISPLAY_CONFIG.getDetailLabel?.() || 'Description',
    detailContent: config.getDetailContent?.(node) || DEFAULT_ASSOCIATION_DISPLAY_CONFIG.getDetailContent?.(node) || '',
    detailContentIsRichText: config.getDetailContentIsRichText?.(node) ?? DEFAULT_ASSOCIATION_DISPLAY_CONFIG.getDetailContentIsRichText?.(node) ?? false,
  }
}

export const asAssociationsData = <TRootField extends string = string, TSectionKey extends string = string>(data: object | undefined): AssociationsData<TRootField, TSectionKey> | undefined =>
  data as AssociationsData<TRootField, TSectionKey> | undefined

export const buildRelatedInvalidateKeys = (initialDataKeys: Record<string, string>): readonly (readonly unknown[])[] => Object.values(initialDataKeys).map((k) => [k] as const)

type InitialIdsConfig<TRootField extends string, TFieldKey extends string> = {
  dataRootField: TRootField
  initialDataKeys: Record<TFieldKey, string>
}

export type AssociationInitialIds<TConfig extends InitialIdsConfig<string, string>> = TObjectAssociationMap<Extract<keyof TConfig['initialDataKeys'], string>>

export const buildInitialAssociationIds = <TRootField extends string, TFieldKey extends string>(
  config: InitialIdsConfig<TRootField, TFieldKey>,
  associationsData: AssociationsData<TRootField> | undefined,
): TObjectAssociationMap<TFieldKey> => {
  const result: TObjectAssociationMap<TFieldKey> = {}
  if (!associationsData) return result

  const root = associationsData[config.dataRootField] as AssociationsRoot | undefined
  if (!root) return result

  for (const [inputName, edgesField] of Object.entries(config.initialDataKeys) as [TFieldKey, string][]) {
    const connection = root[edgesField]
    result[inputName] = connection?.edges?.flatMap((edge) => (edge?.node?.id ? [edge.node.id] : [])) ?? []
  }
  return result
}

export const buildMutationKey = <TPrefix extends 'add' | 'remove', TFieldKey extends string>(prefix: TPrefix, key: TFieldKey): TAssociationMutationKey<TPrefix, TFieldKey> => {
  return `${prefix}${key.charAt(0).toUpperCase()}${key.slice(1)}` as TAssociationMutationKey<TPrefix, TFieldKey>
}

export const getAssociationDiffs = <TFieldKey extends string>(
  initial: TObjectAssociationMap<TFieldKey>,
  current: TObjectAssociationMap<TFieldKey>,
): { added: TObjectAssociationMap<TFieldKey>; removed: TObjectAssociationMap<TFieldKey> } => {
  const added: TObjectAssociationMap<TFieldKey> = {}
  const removed: TObjectAssociationMap<TFieldKey> = {}

  const allKeys = new Set([...Object.keys(initial), ...Object.keys(current)])

  for (const key of allKeys) {
    const typedKey = key as TFieldKey
    const initialSet = new Set(initial[typedKey] ?? [])
    const currentSet = new Set(current[typedKey] ?? [])

    const addedItems = [...currentSet].filter((id) => !initialSet.has(id))
    const removedItems = [...initialSet].filter((id) => !currentSet.has(id))

    if (addedItems.length > 0) added[typedKey] = addedItems
    if (removedItems.length > 0) removed[typedKey] = removedItems
  }

  return { added, removed }
}

export const getChangedAssociationIds = (current: TObjectAssociationMap<string>, input: TAssociationUpdateInput<string>, associationKeys: readonly string[]): TObjectAssociationMap<string> =>
  Object.fromEntries(
    associationKeys.flatMap((key) => {
      const added = input[buildMutationKey('add', key)] ?? []
      const removed = new Set(input[buildMutationKey('remove', key)] ?? [])
      if (added.length === 0 && removed.size === 0) return []
      return [[key, [...new Set([...(current[key] ?? []), ...added])].filter((id) => !removed.has(id))]]
    }),
  )

export const hasAssociationChanges = <TFieldKey extends string>(initial: TObjectAssociationMap<TFieldKey>, current: TObjectAssociationMap<TFieldKey>): boolean => {
  const { added, removed } = getAssociationDiffs(initial, current)

  return Object.keys(added).length > 0 || Object.keys(removed).length > 0
}

export const getAssociationInput = <TFieldKey extends string>(initialData: TObjectAssociationMap<TFieldKey>, associations: TObjectAssociationMap<TFieldKey>): TAssociationUpdateInput<TFieldKey> => {
  const { added, removed } = getAssociationDiffs(initialData, associations)
  const payload: TAssociationUpdateInput<TFieldKey> = {}

  for (const [key, ids] of Object.entries(added) as [TFieldKey, string[]][]) {
    if (ids.length > 0) {
      payload[buildMutationKey('add', key)] = ids
    }
  }

  for (const [key, ids] of Object.entries(removed) as [TFieldKey, string[]][]) {
    if (ids.length > 0) {
      payload[buildMutationKey('remove', key)] = ids
    }
  }

  return payload
}

export const splitAssociationFields = <TFieldKey extends string, TValues extends Partial<Record<TFieldKey, string[] | undefined>>>(
  values: TValues,
  associationKeys: readonly TFieldKey[],
): { fields: Omit<TValues, TFieldKey>; associations: TObjectAssociationMap<TFieldKey> } => {
  const keySet = new Set<string>(associationKeys)
  const fields = Object.fromEntries(Object.entries(values).filter(([key]) => !keySet.has(key))) as Omit<TValues, TFieldKey>
  const associations: TObjectAssociationMap<TFieldKey> = {}
  associationKeys.forEach((key) => {
    const ids = values[key]
    if (ids?.length) associations[key] = ids
  })
  return { fields, associations }
}

export const buildAssociationPayload = <TFieldKey extends string>(
  associationKeys: readonly TFieldKey[],
  formData: Partial<Record<TFieldKey, string[] | undefined>>,
  isCreate: boolean,
  initialAssociations: TObjectAssociationMap<TFieldKey>,
): TObjectAssociationMap<TFieldKey> | TAssociationUpdateInput<TFieldKey> => {
  const associationFields: Partial<Record<TFieldKey, string[] | undefined>> = {}
  for (const key of associationKeys) {
    associationFields[key] = formData[key]
  }

  if (isCreate) {
    const payload: TObjectAssociationMap<TFieldKey> = {}
    const associationEntries = Object.entries(associationFields) as [TFieldKey, string[] | undefined][]
    associationEntries.forEach(([key, ids]) => {
      if (ids?.length) payload[key] = ids
    })
    return payload
  }

  const currentAssociations: TObjectAssociationMap<TFieldKey> = {}
  const associationEntries = Object.entries(associationFields) as [TFieldKey, string[] | undefined][]
  associationEntries.forEach(([key, ids]) => {
    if (ids) currentAssociations[key] = ids
  })
  if (Object.keys(currentAssociations).length > 0) {
    return getAssociationInput(initialAssociations, currentAssociations)
  }
  return {}
}
