import { createSlatePlugin } from 'platejs'
import { TemplatePlaceholderLeaf } from '../../ui/template-placeholder-node'
import { decoratePlaceholders, TEMPLATE_PLACEHOLDER_KEY } from './template-placeholder-base-kit'

export const TemplatePlaceholderPlugin = createSlatePlugin({
  key: TEMPLATE_PLACEHOLDER_KEY,
  node: { isLeaf: true, component: TemplatePlaceholderLeaf },
  decorate: decoratePlaceholders,
})

export const TemplatePlaceholderKit = [TemplatePlaceholderPlugin]
