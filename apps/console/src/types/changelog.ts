export type ChangelogEntry = {
  guid: string
  title: string
  link: string
  publishedAt: string
  tags: string[]
}

export type ChangelogResponse = {
  entries: ChangelogEntry[]
}
