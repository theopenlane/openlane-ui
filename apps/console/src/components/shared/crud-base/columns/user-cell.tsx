import { Avatar, type AvatarEntityLike } from '@/components/shared/avatar/avatar'
import { TruncatedCell } from '@theopenlane/ui/data-table'

import { MemberDisplay } from '@/components/shared/user-display/author-cell'

type UserCellProps = {
  user: AvatarEntityLike | null | undefined
  fallback?: string
  className?: string
}

export const UserCell = ({ user, fallback, className = 'h-6 w-6' }: UserCellProps) => {
  if (!user) {
    if (fallback) {
      return <span className="text-muted-foreground">{fallback}</span>
    }
    return <span className="text-muted-foreground italic">Deleted user</span>
  }

  return (
    <MemberDisplay isDeleted={user.isDeleted} displayName={user.displayName || fallback || '-'} avatarClassName={className}>
      <div className="flex min-w-0 items-center gap-2">
        <Avatar entity={user} className={className} />
        <TruncatedCell portal>{user.displayName || '-'}</TruncatedCell>
      </div>
    </MemberDisplay>
  )
}
