import Ajv2020, { type AnySchemaObject, type ErrorObject } from 'ajv/dist/2020'
import addFormats from 'ajv-formats'

export type TGuidanceMapping<TSource> = {
  field: string
  path: string
  label: string
  page: string
  href: string
  docs: string
  value: (source: TSource) => unknown
  items?: Record<string, { field: string; label: string }>
  missing?: string
  invalid?: string
}

export type TGuidanceIssue = {
  field: string
  label: string
  page: string
  href: string
  kind: 'missing' | 'invalid'
  message: string
}

export type TGuidanceInfo = {
  title: string
  description: string
  required: boolean
  within?: string
  docs: string
}

type TGuidanceConfig<TSource> = {
  schema: AnySchemaObject
  references: AnySchemaObject[]
  mappings: TGuidanceMapping<TSource>[]
}

const FORMAT_MESSAGES: Record<string, string> = {
  uri: 'Enter a full web address, such as https://example.com.',
  email: 'Enter a valid email address.',
  date: 'Enter a valid date.',
}

const segments = (path: string) => path.split('/').slice(1)

// containsRule is the property value a list must hold at least once, as its contains rule words it
const containsRule = ({ keyword, parentSchema }: ErrorObject): AnySchemaObject | undefined =>
  keyword === 'contains' ? Object.values<AnySchemaObject>(parentSchema?.contains?.properties ?? {})[0] : undefined

const keywordMessage = (error: ErrorObject): string => {
  const { keyword, params, parentSchema } = error

  switch (keyword) {
    case 'required':
      return 'FedRAMP requires this value.'
    case 'contains': {
      const rule = containsRule(error)
      return rule ? `Add one with the ${String(rule.title).toLowerCase()} "${rule.const}". FedRAMP requires it.` : 'FedRAMP requires another entry here.'
    }
    case 'format':
      return FORMAT_MESSAGES[params.format] ?? 'This value is not in the format FedRAMP expects.'
    case 'enum':
      return `Choose one of: ${params.allowedValues.join(', ')}.`
    case 'const':
      return parentSchema?.description ?? `FedRAMP expects "${params.allowedValue}" here.`
    default:
      return 'This value is not in the format FedRAMP expects.'
  }
}

// createGuidance compares the values of a form against a FedRAMP schema. The schema supplies the rules
// and the wording, the mappings say which form field fills which part of the published document
export const createGuidance = <TSource>({ schema, references, mappings }: TGuidanceConfig<TSource>) => {
  const ajv = new Ajv2020({ allErrors: true, verbose: true, strict: false })
  addFormats(ajv)
  references.forEach((reference) => ajv.addSchema(reference))
  const validate = ajv.compile(schema)

  const resolve = (node: AnySchemaObject): AnySchemaObject => (node.$ref ? { ...(ajv.getSchema(new URL(node.$ref, schema.$id).href)?.schema as AnySchemaObject), ...node } : node)

  const schemaAt = (path: string) => {
    let node = schema
    let required = true
    let within: string | undefined

    for (const segment of segments(path)) {
      if (!required) within ??= node.title
      const isIndex = /^\d+$/.test(segment)
      required = !isIndex && !!node.required?.includes(segment)
      node = resolve((isIndex ? node.items : node.properties?.[segment]) ?? {})
    }

    return { node, required, within }
  }

  // containers the schema always requires are created empty, so the values missing inside them are reported one by one
  const assemble = (source: TSource) => {
    const document: Record<string, unknown> = {}

    mappings.forEach(({ path, value }) => {
      const keys = segments(path)
      const leaf = value(source)
      let parent = document

      for (const [index, key] of keys.entries()) {
        if (index === keys.length - 1) {
          if (leaf !== undefined) parent[key] = leaf
          return
        }

        const container = schemaAt(`/${keys.slice(0, index + 1).join('/')}`)
        if (parent[key] === undefined && leaf === undefined && !(container.required && !container.within)) return
        parent[key] ??= {}
        parent = parent[key] as Record<string, unknown>
      }
    })

    return document
  }

  const toIssue = (error: ErrorObject): TGuidanceIssue[] => {
    if (error.keyword === 'if' || error.schemaPath.includes('/contains/')) return []

    const pointer = error.keyword === 'required' ? `${error.instancePath}/${error.params.missingProperty}` : error.instancePath
    const mapping = mappings.filter(({ path }) => pointer === path || pointer.startsWith(`${path}/`)).sort((a, b) => b.path.length - a.path.length)[0]
    if (!mapping) return []

    const rest = segments(pointer.slice(mapping.path.length))
    const item = rest.length === 2 ? mapping.items?.[rest[1]] : undefined
    const kind = error.keyword === 'required' || error.keyword === 'contains' ? 'missing' : 'invalid'
    const override = kind === 'missing' ? mapping.missing : mapping.invalid
    const rule = containsRule(error)

    return [
      {
        field: item ? `${mapping.field}.${rest[0]}.${item.field}` : mapping.field,
        label: item ? `${item.label}, row ${Number(rest[0]) + 1}` : rule ? `${mapping.label}: ${rule.const}` : mapping.label,
        page: mapping.page,
        href: mapping.href,
        kind,
        message: (rest.length === 0 && override) || keywordMessage(error),
      },
    ]
  }

  // evaluate returns what the schema still needs from the values, none when the document they produce conforms
  const evaluate = (source: TSource): TGuidanceIssue[] => {
    validate(assemble(source))

    return (validate.errors ?? []).flatMap(toIssue).filter((issue, index, issues) => issues.findIndex((other) => other.field === issue.field && other.message === issue.message) === index)
  }

  // describe returns how the schema defines the value a form field fills, null for a field the schema does not use
  const describe = (field: string): TGuidanceInfo | null => {
    const mapping = mappings.find((candidate) => field === candidate.field || (candidate.items && field.startsWith(`${candidate.field}.`)))
    if (!mapping) return null

    const [index, itemField] = field === mapping.field ? [] : field.slice(mapping.field.length + 1).split('.')
    const property = Object.keys(mapping.items ?? {}).find((name) => mapping.items?.[name].field === itemField)
    if (index !== undefined && !property) return null

    const { node, required, within } = schemaAt(property ? `${mapping.path}/${index}/${property}` : mapping.path)

    return { title: node.title ?? mapping.label, description: node.description ?? '', required, within, docs: mapping.docs }
  }

  return { evaluate, describe }
}
