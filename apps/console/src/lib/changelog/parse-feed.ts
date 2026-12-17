import { XMLParser } from 'fast-xml-parser'
import { z } from 'zod'
import type { ChangelogEntry } from '@/types/changelog'
import { toHumanLabel } from '@/utils/strings'

const CHANGELOG_CATEGORY = 'changelog'
const HIDDEN_CATEGORIES = new Set([CHANGELOG_CATEGORY, 'feature'])
const CHANGELOG_TITLE_PREFIX = /^\[changelog\]\s*/i
const REPEATED_TAGS = new Set(['item', 'category'])

const itemSchema = z.object({
  guid: z.string().min(1),
  title: z.string().min(1),
  link: z.url({ protocol: /^https$/ }),
  pubDate: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
  category: z.array(z.string()).default([]),
})

const feedSchema = z.object({
  rss: z.object({
    channel: z.object({
      item: z.array(itemSchema.nullable().catch(null)),
    }),
  }),
})

const parser = new XMLParser({ parseTagValue: false, htmlEntities: true, isArray: (tagName) => REPEATED_TAGS.has(tagName) })

type FeedItem = z.infer<typeof itemSchema>

const isChangelogItem = (item: FeedItem | null): item is FeedItem => !!item?.category.some((category) => category.toLowerCase() === CHANGELOG_CATEGORY)

const toEntry = ({ guid, title, link, pubDate, category }: FeedItem): ChangelogEntry => ({
  guid,
  title: title.replace(CHANGELOG_TITLE_PREFIX, ''),
  link,
  publishedAt: new Date(pubDate).toISOString(),
  tags: category.filter((tag) => tag && !HIDDEN_CATEGORIES.has(tag.toLowerCase())).map(toHumanLabel),
})

export const parseChangelogFeed = (xml: string, limit: number): ChangelogEntry[] =>
  feedSchema
    .parse(parser.parse(xml))
    .rss.channel.item.filter(isChangelogItem)
    .map(toEntry)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, limit)
