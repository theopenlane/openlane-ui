'use client'

import React from 'react'
import { KeyRound } from 'lucide-react'
import { Badge } from '@repo/ui/badge'
import { SystemTooltip } from '@repo/ui/system-tooltip'
import { Logo } from '@repo/ui/logo'
import { cn } from '@repo/ui/lib/utils'
import { Avatar } from '@/components/shared/avatar/avatar'
import { type AuthorMaps, type ResolvedAuthor, resolveAuthor } from '@/lib/authors'

type AuthorDisplayProps = {
  author: ResolvedAuthor
  showAvatar?: boolean
  className?: string
  avatarClassName?: string
}

export const AuthorDisplay: React.FC<AuthorDisplayProps> = ({ author, showAvatar = true, className, avatarClassName }) => {
  if (author.kind === 'removed' || (author.kind === 'user' && author.user.isDeleted)) {
    const { displayName } = author
    const words = displayName.trim().split(/\s+/)
    const initials = (words[0].charAt(0) + (words.length > 1 ? words[words.length - 1].charAt(0) : '')).toUpperCase()

    return (
      <span className={cn('inline-flex min-w-0 items-center gap-1.5 text-muted-foreground', className)}>
        {showAvatar && (
          <span aria-hidden="true" className={cn('inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs', avatarClassName)}>
            {initials}
          </span>
        )}
        <span className="truncate">{displayName}</span>
        <SystemTooltip
          portal
          content={`ℹ️ ${displayName} is no longer a member of this organization`}
          icon={
            <Badge variant="outline" tabIndex={0}>
              Removed
            </Badge>
          }
        />
      </span>
    )
  }

  const content = (() => {
    switch (author.kind) {
      case 'user':
        return showAvatar && <Avatar entity={author.user} className={cn('h-6 w-6', avatarClassName)} />
      case 'support':
      case 'integration':
        return (
          showAvatar && (
            <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full border bg-card', avatarClassName)}>
              <Logo asIcon width={14} />
            </span>
          )
        )
      case 'token':
        return (
          showAvatar && (
            <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center', avatarClassName)}>
              <KeyRound size={16} />
            </span>
          )
        )
      case 'unknown':
      case 'deleted':
      case 'unresolved':
        return null
    }
  })()

  return (
    <span
      className={cn(
        'flex items-center gap-1 text-sm',
        (author.kind === 'deleted' || author.kind === 'unknown' || author.kind === 'unresolved') && 'text-muted-foreground',
        author.kind === 'deleted' && 'italic',
        className,
      )}
    >
      {content}
      {author.displayName}
    </span>
  )
}

type MemberDisplayProps = {
  isDeleted?: boolean | null
  displayName?: string | null
  avatarClassName?: string
  children: React.ReactNode
}

export const MemberDisplay = ({ isDeleted, displayName, avatarClassName, children }: MemberDisplayProps) => {
  if (isDeleted && displayName != null) {
    return <AuthorDisplay author={{ kind: 'removed', displayName }} avatarClassName={avatarClassName} />
  }

  return children
}

type AuthorCellProps = AuthorMaps & {
  id?: string | null
  showAvatar?: boolean
  className?: string
  avatarClassName?: string
  emptyLabel?: string
}

export const AuthorCell: React.FC<AuthorCellProps> = ({ id, showAvatar, className, avatarClassName, emptyLabel, ...authorMaps }) => {
  if (!id && emptyLabel !== undefined) return <span className={cn('text-muted-foreground', className)}>{emptyLabel}</span>
  return <AuthorDisplay author={resolveAuthor(id, authorMaps)} showAvatar={showAvatar} className={className} avatarClassName={avatarClassName} />
}
