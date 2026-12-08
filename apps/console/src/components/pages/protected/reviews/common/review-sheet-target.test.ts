import { resolveReviewSheetTarget } from './review-sheet-target'

const ALL_LINKS = { vendorId: 'vendor-1', riskId: 'risk-1', controlId: 'control-1' }

describe('resolveReviewSheetTarget', () => {
  test.each([
    { name: 'Vendor category opens the vendor sheet', input: { ...ALL_LINKS, reviewKindName: 'Vendor' }, expected: 'vendor' },
    { name: 'Control Test category opens the control sheet over a linked risk', input: { ...ALL_LINKS, reviewKindName: 'Control Test' }, expected: 'control' },
    { name: 'the category match ignores case and surrounding whitespace', input: { ...ALL_LINKS, reviewKindName: '  control test ' }, expected: 'control' },
    { name: 'a category without its object falls back to links', input: { riskId: 'risk-1', reviewKindName: 'Vendor' }, expected: 'risk' },
    { name: 'Control Test without a control falls back to links', input: { vendorId: 'vendor-1', riskId: 'risk-1', reviewKindName: 'Control Test' }, expected: 'vendor' },
    { name: 'another category uses the link order', input: { ...ALL_LINKS, reviewKindName: 'Annual' }, expected: 'vendor' },
    { name: 'no category: vendor first', input: ALL_LINKS, expected: 'vendor' },
    { name: 'no category: risk before control', input: { riskId: 'risk-1', controlId: 'control-1' }, expected: 'risk' },
    { name: 'no category: control alone', input: { controlId: 'control-1', reviewKindName: null }, expected: 'control' },
    { name: 'nothing linked', input: { reviewKindName: 'Vendor' }, expected: null },
  ])('$name', ({ input, expected }) => {
    expect(resolveReviewSheetTarget(input)?.kind ?? null).toBe(expected)
  })

  test('the target carries the id of the chosen object', () => {
    expect(resolveReviewSheetTarget({ ...ALL_LINKS, reviewKindName: 'Control Test' })).toEqual({ kind: 'control', id: 'control-1' })
    expect(resolveReviewSheetTarget({ riskId: 'risk-1', controlId: 'control-1' })).toEqual({ kind: 'risk', id: 'risk-1' })
  })
})
