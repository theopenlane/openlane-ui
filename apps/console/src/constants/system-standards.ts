export type TSystemStandard = {
  shortName: string
  framework: string
  refCodePrefix?: string
}

export const OPENLANE_BASELINE_STANDARD = {
  shortName: 'OL Baseline',
  framework: 'openlane-standard',
  refCodePrefix: 'OL-',
} as const satisfies TSystemStandard

export const OPENLANE_TRUST_CENTER_STANDARD = {
  shortName: 'OTS',
  framework: 'openlane-trust-center',
} as const satisfies TSystemStandard

export const CUSTOM_TRUST_CENTER_FRAMEWORK = 'TC'

const TRUST_CENTER_FRAMEWORKS: string[] = [OPENLANE_TRUST_CENTER_STANDARD.shortName, CUSTOM_TRUST_CENTER_FRAMEWORK]

export const isTrustCenterFramework = (referenceFramework?: string | null): boolean => !!referenceFramework && TRUST_CENTER_FRAMEWORKS.includes(referenceFramework)

export const excludeTrustCenterControls = <T extends { referenceFramework?: string | null }>(controls?: T[] | null): T[] =>
  (controls ?? []).filter((control) => !isTrustCenterFramework(control.referenceFramework))
