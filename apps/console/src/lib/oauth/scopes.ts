export const READ_VERB = 'read'
export const WRITE_VERB = 'write'
export const DELETE_VERB = 'delete'

const RELATIONS = [
  { relation: 'can_view', verb: READ_VERB },
  { relation: 'can_edit', verb: WRITE_VERB },
  { relation: 'can_delete', verb: DELETE_VERB },
]

export const parseScope = (scope: string) => {
  const normalized = scope.trim().toLowerCase()
  const separator = normalized.indexOf(':')
  const object = separator === -1 ? normalized : normalized.slice(0, separator)
  const verb = separator === -1 ? '' : normalized.slice(separator + 1)

  const alias = RELATIONS.find((candidate) => candidate.verb === verb)
  const relation = verb ? `${alias?.relation ?? verb}_${object}` : object
  const match = RELATIONS.find((candidate) => relation.startsWith(`${candidate.relation}_`))

  return match ? { object: relation.slice(match.relation.length + 1), verb: match.verb } : { object, verb }
}
