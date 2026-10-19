import { EntityOrderField, OrderDirection, type EntityType, type EntityWhereInput, type GetAdoptedEntitiesQuery } from '@repo/codegen/src/schema'

export const VENDOR_ENTITY_TYPE_NAME = 'vendor'

export const CATALOG_ORDER_BY = [{ field: EntityOrderField.name, direction: OrderDirection.ASC }]

export const buildCatalogWhere = (term: string): EntityWhereInput | undefined => {
  const search = term.trim()
  if (!search) return undefined
  return { or: [{ nameContainsFold: search }, { displayNameContainsFold: search }, { domainsHas: search }] }
}

type AdoptedEdges = NonNullable<GetAdoptedEntitiesQuery['entities']>['edges']

export const mapAdoptedByCatalogId = (edges: AdoptedEdges | undefined): Map<string, string> => {
  const adopted = new Map<string, string>()
  for (const edge of edges ?? []) {
    const node = edge?.node
    if (node?.catalogEntityID) adopted.set(node.catalogEntityID, node.id)
  }
  return adopted
}

type EntityTypeCandidate = Pick<EntityType, 'id' | 'systemOwned'>

export const pickVendorEntityTypeId = (entityTypes: EntityTypeCandidate[]): string | undefined => {
  const orgOwned = entityTypes.find((entityType) => !entityType.systemOwned)
  return (orgOwned ?? entityTypes[0])?.id
}
