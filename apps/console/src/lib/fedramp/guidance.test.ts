import { overviewGuidance, type TOverviewSource } from './certification-package-overview'

const COMPLETE: TOverviewSource = {
  companyName: 'Acme',
  companyDomain: 'acme.com',
  contacts: [
    { type: 'Security', name: 'Security team', email: 'security@acme.com' },
    { type: 'Sales', email: 'sales@acme.com' },
  ],
  serviceOverview: { name: 'Acme Cloud', acronym: 'AC', description: 'Hosted widgets', fedrampPackageId: 'FR123', assessorName: 'Assessor Inc', assessorId: '123456' },
  serviceModel: 'SAAS',
  deploymentModel: 'GOVERNMENT_COMMUNITY_CLOUD',
  businessCategory: 'ARTIFICIAL_INTELLIGENCE',
  certificationType: 'TWENTY_X',
  certificationPath: 'PROGRAM',
  certificationClass: 'B',
  services: [{ name: 'Widgets', description: 'Makes widgets', dateAvailable: '2026-01-05T00:00:00Z' }],
  logoFile: { id: '01ABC' },
}

const issuesFor = (source: TOverviewSource) => overviewGuidance.evaluate(source).map(({ field, kind }) => `${field}:${kind}`)

describe('overviewGuidance.evaluate', () => {
  test('reports nothing for values that conform to the schema', () => {
    expect(overviewGuidance.evaluate(COMPLETE)).toEqual([])
  })

  test('reports every value the schema requires when nothing is filled in', () => {
    expect(issuesFor({}).sort()).toEqual(
      [
        'companyName:missing',
        'productURL:missing',
        'logo:missing',
        'contacts:missing',
        'contacts:missing',
        'overview.name:missing',
        'overview.acronym:missing',
        'overview.description:missing',
        'overview.fedrampPackageId:missing',
        'certificationType:missing',
        'serviceModel:missing',
        'deploymentModel:missing',
      ].sort(),
    )
  })

  test('names the contact types the schema looks for', () => {
    const issues = overviewGuidance.evaluate({ ...COMPLETE, contacts: [{ type: 'security' }] })

    expect(issues.map(({ label, message }) => `${label} | ${message}`)).toEqual([
      'Contacts: Security | Add one with the contact type "Security". FedRAMP requires it.',
      'Contacts: Sales | Add one with the contact type "Sales". FedRAMP requires it.',
    ])
  })

  test('counts the security email address as the Security contact', () => {
    expect(issuesFor({ ...COMPLETE, contacts: [{ type: 'Sales' }], securityContact: 'security@acme.com' })).toEqual([])
  })

  test('uses the company domain as the website when there is no product URL', () => {
    expect(issuesFor({ ...COMPLETE, companyDomain: '' })).toEqual(['productURL:missing'])
  })

  test('flags malformed values on the field that holds them', () => {
    const issues = overviewGuidance.evaluate({
      ...COMPLETE,
      serviceOverview: { ...COMPLETE.serviceOverview, assessorId: '12AB' },
      logoFile: null,
      logoRemoteURL: 'https://acme.com/logo',
      contacts: [...(COMPLETE.contacts ?? []), { type: 'Primary', email: 'not-an-email' }],
    })

    expect(issues.map(({ field, kind, message }) => `${field}:${kind}:${message}`)).toEqual([
      'logo:invalid:The logo URL must be a full address starting with https:// that points to a PNG, JPEG, GIF, SVG, WebP, ICO, BMP, or TIFF file.',
      'contacts.2.email:invalid:Enter a valid email address.',
      'overview.assessorId:invalid:Enter the six-digit ID FedRAMP assigned to your assessor.',
    ])
  })

  test('asks for the assessor ID once an assessor is named', () => {
    expect(issuesFor({ ...COMPLETE, serviceOverview: { ...COMPLETE.serviceOverview, assessorId: '' } })).toEqual(['overview.assessorId:missing'])
  })

  test('asks for a description of each listed service', () => {
    const issues = overviewGuidance.evaluate({ ...COMPLETE, services: [{ name: 'Widgets', description: 'Makes widgets' }, { name: 'Gadgets' }] })

    expect(issues.map(({ field, label }) => `${field}:${label}`)).toEqual(['services.1.description:Service description, row 2'])
  })

  test('explains the rule between certification path and type in the words of the schema', () => {
    const issues = overviewGuidance.evaluate({ ...COMPLETE, certificationPath: 'AGENCY' })

    expect(issues.map(({ field, message }) => `${field}:${message}`)).toEqual(['certificationType:The Agency Certification Path is only available for the Rev5 Certification Type (FRD-CPH).'])
  })
})

describe('overviewGuidance.describe', () => {
  test('reads the title, description and requirement from the schema', () => {
    expect(overviewGuidance.describe('overview.acronym')).toMatchObject({
      title: 'Service Acronym',
      description: 'Short acronym or abbreviation for the Cloud Service Offering.',
      required: true,
      within: undefined,
    })
    expect(overviewGuidance.describe('overview.ueiNumber')?.required).toBe(false)
  })

  test('follows references and array items', () => {
    expect(overviewGuidance.describe('logo')?.title).toBe('Logo')
    expect(overviewGuidance.describe('contacts.3.type')).toMatchObject({ title: 'Contact Type', required: true, within: 'Contact' })
    expect(overviewGuidance.describe('overview.assessorId')).toMatchObject({ required: true, within: 'Independent Assessor' })
  })

  test('returns null for a field the schema does not use', () => {
    expect(overviewGuidance.describe('overview.securityCategory')).toBeNull()
    expect(overviewGuidance.describe('services.0.inScope')).toBeNull()
  })
})
