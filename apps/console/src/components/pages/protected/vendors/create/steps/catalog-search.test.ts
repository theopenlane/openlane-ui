import { buildCatalogWhere, mapAdoptedByCatalogId, pickVendorEntityTypeId } from './catalog-search'

describe('buildCatalogWhere', () => {
  test('sends no filter when there is no search term', () => {
    // The resolver already restricts the catalog to system-owned, externally visible rows.
    expect(buildCatalogWhere('')).toBeUndefined()
    expect(buildCatalogWhere('   ')).toBeUndefined()
  })

  test('searches name, display name, and domains', () => {
    expect(buildCatalogWhere(' acme ')).toEqual({
      or: [{ nameContainsFold: 'acme' }, { displayNameContainsFold: 'acme' }, { domainsHas: 'acme' }],
    })
  })
})

describe('mapAdoptedByCatalogId', () => {
  test('returns an empty map when nothing was adopted', () => {
    expect(mapAdoptedByCatalogId(undefined).size).toBe(0)
    expect(mapAdoptedByCatalogId([]).size).toBe(0)
  })

  test('maps each catalog row to the organization copy that points at it', () => {
    const adopted = mapAdoptedByCatalogId([
      { node: { id: 'org-1', catalogEntityID: 'cat-1' } },
      null,
      { node: null },
      { node: { id: 'org-2', catalogEntityID: null } },
      { node: { id: 'org-3', catalogEntityID: 'cat-3' } },
    ])

    expect(adopted.get('cat-1')).toBe('org-1')
    expect(adopted.get('cat-3')).toBe('org-3')
    expect(adopted.size).toBe(2)
  })
})

describe('pickVendorEntityTypeId', () => {
  test('returns undefined when the organization has no vendor type', () => {
    expect(pickVendorEntityTypeId([])).toBeUndefined()
  })

  test('prefers the organization-owned type over a system-owned one', () => {
    expect(
      pickVendorEntityTypeId([
        { id: 'system', systemOwned: true },
        { id: 'org', systemOwned: false },
      ]),
    ).toBe('org')
  })

  test('falls back to the system-owned type when it is the only match', () => {
    expect(pickVendorEntityTypeId([{ id: 'system', systemOwned: true }])).toBe('system')
  })
})
