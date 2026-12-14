const FRONTMATTER_PATTERN = /^\uFEFF?---[ \t]*\n(?:([\s\S]*?)\n)?---[ \t]*(?:\n|$)/

export const splitFrontmatter = (markdown: string) => {
  const normalized = markdown.replace(/\r\n?/g, '\n')
  const match = normalized.match(FRONTMATTER_PATTERN)
  return { frontmatter: match?.[1] ?? '', body: normalized.slice(match?.[0].length ?? 0) }
}
