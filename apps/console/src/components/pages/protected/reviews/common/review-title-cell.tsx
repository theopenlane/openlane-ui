import React from 'react'
import { MessageSquare } from 'lucide-react'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { type ReviewsNodeNonNull } from '@/lib/graphql-hooks/review'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { htmlToText } from '@/lib/html/html-to-text'
import { resolveAuthorName, type AuthorMaps } from '@/lib/authors'
import { pluralizeWithCount } from '@/utils/strings'

const firstLine = (html: string) =>
  htmlToText(html)
    .split('\n')
    .find((line) => line.trim())
    ?.trim() ?? ''

const LatestCommentPreview: React.FC<{ author: string; text: string }> = ({ author, text }) => (
  <div className="max-w-64">
    <p className="font-medium">{author}</p>
    <p className="truncate text-muted-foreground">{firstLine(text)}</p>
  </div>
)

type TReviewTitleCellProps = {
  review: ReviewsNodeNonNull
  authorMaps: AuthorMaps
}

export const ReviewTitleCell: React.FC<TReviewTitleCellProps> = ({ review, authorMaps }) => {
  const commentCount = review.latestComments?.totalCount ?? 0
  const latest = getNodes(review.latestComments)[0]

  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="truncate">{review.title || '—'}</span>
      {commentCount > 0 && (
        <SystemTooltip
          icon={
            <span className="flex shrink-0 items-center gap-1 text-muted-foreground">
              <MessageSquare size={14} aria-hidden />
              <span aria-hidden>{commentCount}</span>
              <span className="sr-only">{pluralizeWithCount(commentCount, 'comment')}</span>
            </span>
          }
          content={latest ? <LatestCommentPreview author={resolveAuthorName(latest.createdBy, authorMaps)} text={latest.text} /> : pluralizeWithCount(commentCount, 'comment')}
          portal
        />
      )}
    </span>
  )
}
