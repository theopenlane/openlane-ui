'use client'

import React from 'react'
import { KeyRound, UserX } from 'lucide-react'
import { Badge } from '@theopenlane/ui/badge'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { Logo } from '@theopenlane/ui/logo'
import { cn } from '@theopenlane/ui/lib/utils'
import { Avatar, type AvatarProps } from '@/components/shared/avatar/avatar'
import { type AuthorMaps, type ResolvedAuthor, resolveAuthor } from '@/lib/authors'

type AuthorDisplayProps = {
  avatarVariant?: AvatarProps['variant']
  author: ResolvedAuthor
  showAvatar?: boolean
  className?: string
  avatarClassName?: string
}

export const AuthorDisplay: React.FC<AuthorDisplayProps> = ({ author, showAvatar = true, className, avatarClassName, avatarVariant }) => {
  if (author.kind === 'removed' || (author.kind === 'user' && author.user.isDeleted)) {
    const { displayName } = author

    return (
      <span className={cn('inline-flex min-w-0 items-center gap-1.5 text-muted-foreground', className)}>
        {showAvatar && <Avatar entity={{ displayName }} variant={avatarVariant} className={cn('h-6 w-6 text-xs', avatarClassName)} fallbackClassName="bg-muted text-muted-foreground" />}
        <span className="truncate">{displayName}</span>
        <SystemTooltip
          portal
          content={
            <span className="flex items-center gap-1">
              <UserX size={14} />
              {`${displayName} is no longer a member of this organization`}
            </span>
          }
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
        return showAvatar && <Avatar variant={avatarVariant} entity={author.user} className={cn('h-6 w-6', avatarClassName)} />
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
  avatarVariant?: AvatarProps['variant']
  isDeleted?: boolean | null
  displayName?: string | null
  avatarClassName?: string
  children: React.ReactNode
}

export const MemberDisplay = ({ isDeleted, displayName, avatarClassName, avatarVariant, children }: MemberDisplayProps) => {
  if (isDeleted && displayName != null) {
    return <AuthorDisplay author={{ kind: 'removed', displayName }} avatarVariant={avatarVariant} avatarClassName={avatarClassName} />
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
