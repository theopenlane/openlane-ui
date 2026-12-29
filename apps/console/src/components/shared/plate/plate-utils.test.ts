import { createSlateEditor, type Value } from 'platejs'
import { BaseEditorKit } from '@theopenlane/ui/components/editor/editor-base-kit.tsx'
import { plateValueToHtml, trimPlateValue } from './plate-convert'
import { canonicalizeDetails, isPlateValueEmpty, VOID_NODE_TYPES } from './plate-utils'

/**
 * Trust center values were saved with the blank leading and trailing paragraphs the editor produces freely.
 * "Empty" is structural rather than truthiness here, since a Plate value is always a non-null array, and a
 * void node counts as content.
 */

const p = (text: string): Value[number] => ({ type: 'p', children: [{ text }] }) as Value[number]

describe('isPlateValueEmpty', () => {
  test('treats null, undefined and an empty string as empty', () => {
    expect(isPlateValueEmpty(null)).toBe(true)
    expect(isPlateValueEmpty(undefined)).toBe(true)
    expect(isPlateValueEmpty('')).toBe(true)
  })

  test('treats an empty node array as empty', () => {
    expect(isPlateValueEmpty([])).toBe(true)
  })

  test('treats a single blank paragraph as empty', () => {
    // The editor's default value — non-null, so a truthiness check would call this content.
    expect(isPlateValueEmpty([p('')])).toBe(true)
  })

  test('treats whitespace-only text as empty', () => {
    expect(isPlateValueEmpty([p('   ')])).toBe(true)
    expect(isPlateValueEmpty([p('\n\t ')])).toBe(true)
  })

  test('treats several blank paragraphs as empty', () => {
    expect(isPlateValueEmpty([p(''), p('  '), p('')])).toBe(true)
  })

  test('treats any real text as non-empty', () => {
    expect(isPlateValueEmpty([p('hello')])).toBe(false)
    expect(isPlateValueEmpty([p(''), p('hello')])).toBe(false)
  })

  test('treats nested blocks and nodes without text as content', () => {
    expect(isPlateValueEmpty([{ type: 'blockquote', children: [p('')] }])).toBe(false)
    expect(isPlateValueEmpty([{ type: 'p', children: [{ text: '' }, { type: 'mention', value: 'Ada', children: [{ text: '' }] }, { text: '' }] }])).toBe(false)
    expect(isPlateValueEmpty([{ type: 'hr', children: [{ text: '' }] }])).toBe(false)
  })

  // The list is written by hand so checking for empty text does not load the editor
  test('knows every node type the editor treats as having no text', () => {
    const editor = createSlateEditor({ plugins: BaseEditorKit })
    const editorVoidTypes = editor.meta.pluginList.filter((plugin) => plugin.node.isVoid).map((plugin) => plugin.node.type)

    expect([...VOID_NODE_TYPES].sort()).toEqual(editorVoidTypes.sort())
  })

  test.each(['<p></p>', '<p> &nbsp;</p>', '<p><br/></p>', '<div><p><strong></strong></p></div>', '<h1></h1><p></p>', '<ul><li></li></ul>'])('treats blank html as empty: %s', (html) => {
    expect(isPlateValueEmpty(html)).toBe(true)
  })

  test.each(['<p>hi</p>', '<p>&lt;</p>', '<p><img src="a.png"/></p>', '<hr/>', '<table><tr><td></td></tr></table>', '<iframe src="https://a.co"></iframe>'])(
    'treats html with content as non-empty: %s',
    (html) => {
      expect(isPlateValueEmpty(html)).toBe(false)
    },
  )

  test('keeps blank columns as content once saved as html', async () => {
    const column = { type: 'column', width: '50%', children: [p('')] }
    const html = await plateValueToHtml([{ type: 'column_group', children: [column, column] }])

    expect(isPlateValueEmpty(html)).toBe(false)
  })
})

describe('trimPlateValue', () => {
  test('returns an empty value unchanged', () => {
    expect(trimPlateValue([])).toEqual([])
  })

  test('drops leading and trailing blank paragraphs', () => {
    const trimmed = trimPlateValue([p(''), p('hello'), p('')])

    expect(trimmed).toHaveLength(1)
    expect(trimmed[0]).toMatchObject({ type: 'p' })
  })

  test('keeps blank paragraphs in the MIDDLE, which are deliberate spacing', () => {
    const trimmed = trimPlateValue([p(''), p('a'), p(''), p('b'), p('')])

    expect(trimmed).toHaveLength(3)
  })

  test('trims whitespace at the very start and end of the text', () => {
    const trimmed = trimPlateValue([p('  hello  ')])

    expect(JSON.stringify(trimmed)).toContain('hello')
    expect(JSON.stringify(trimmed)).not.toContain('  hello')
  })

  test('collapses an all-blank value to nothing', () => {
    expect(trimPlateValue([p(''), p('  ')])).toEqual([])
  })

  test('does not mutate the input value', () => {
    const original: Value = [p(''), p('  hello  '), p('')]
    const snapshot = JSON.stringify(original)

    trimPlateValue(original)

    expect(JSON.stringify(original)).toBe(snapshot)
  })

  test('leaves an already-trimmed value alone', () => {
    const value: Value = [p('hello')]

    expect(JSON.stringify(trimPlateValue(value))).toBe(JSON.stringify(value))
  })
})

describe('canonicalizeDetails', () => {
  test('produces the same string regardless of key order', () => {
    const a = [{ type: 'p', children: [{ text: 'hi' }] }] as Value
    const b = [{ children: [{ text: 'hi' }], type: 'p' }] as Value

    expect(canonicalizeDetails(a)).toBe(canonicalizeDetails(b))
  })

  test('distinguishes different content', () => {
    expect(canonicalizeDetails([p('a')] as Value)).not.toBe(canonicalizeDetails([p('b')] as Value))
  })
})
