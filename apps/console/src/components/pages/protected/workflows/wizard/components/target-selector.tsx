import { useMemo, useState } from 'react'
import { Badge } from '@theopenlane/ui/badge'
import { Label } from '@theopenlane/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@theopenlane/ui/popover'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@theopenlane/ui/command'
import { X, KeyRound } from 'lucide-react'
import type { User } from '@repo/codegen/src/schema'
import { Avatar } from '@/components/shared/avatar/avatar'
import { useGetOrgMemberships } from '@/lib/graphql-hooks/member'
import { useAsyncCommandSearch } from '@theopenlane/ui/use-async-command-search'
import { useGetAllGroups, type GroupsNode } from '@/lib/graphql-hooks/group'
import type { TargetSelectorProps } from '../types'
import { buildTargetKey, formatResolverLabel } from '../utils'
import { FormMessage } from '@theopenlane/ui/form'

const ResolverIcon = () => {
  return (
    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-avatar text-button-text">
      <KeyRound className="h-3 w-3" />
    </div>
  )
}

export const TargetSelector = ({ targets, onAdd, onRemove, resolverKeys, getTargetLabel, error }: TargetSelectorProps) => {
  const [open, setOpen] = useState(false)
  const { searchText, setSearchText, term, debouncedTerm, getIsSearching } = useAsyncCommandSearch()

  const searchWhere = debouncedTerm ? { hasUserWith: [{ displayNameContainsFold: debouncedTerm }] } : undefined
  const { members, isFetching: isFetchingUsers } = useGetOrgMemberships({ where: searchWhere })
  const userMap = useMemo(() => {
    const map = new Map<string, User>()
    for (const m of members) {
      if (m?.user) map.set(m.user.id, m.user as User)
    }
    return map
  }, [members])
  const userOptions = useMemo(() => Array.from(userMap.values()).map((u) => ({ label: u.displayName || '', value: u.id })), [userMap])

  const groupSearchWhere = debouncedTerm ? { displayNameContainsFold: debouncedTerm } : undefined
  const { groups, isFetching: isFetchingGroups } = useGetAllGroups({ where: groupSearchWhere })
  const groupMap = useMemo(() => {
    const map = new Map<string, GroupsNode>()
    for (const g of groups) {
      if (g?.id) map.set(g.id, g)
    }
    return map
  }, [groups])
  const groupOptions = useMemo(() => groups.map((g) => ({ label: g.displayName || '', value: g.id || '' })), [groups])

  const selectedKeys = useMemo(() => new Set(targets.map(buildTargetKey)), [targets])

  const isSearching = getIsSearching(isFetchingUsers, isFetchingGroups)

  const filteredUsers = useMemo(() => (isSearching ? [] : userOptions.filter((u) => !selectedKeys.has(`USER:${u.value}`))), [isSearching, userOptions, selectedKeys])
  const filteredGroups = useMemo(() => (isSearching ? [] : groupOptions.filter((g) => !selectedKeys.has(`GROUP:${g.value}`))), [isSearching, groupOptions, selectedKeys])
  const filteredResolvers = useMemo(() => {
    const lowerSearch = term.toLowerCase()
    return resolverKeys
      .map((key) => ({ label: formatResolverLabel(key), value: key }))
      .filter((r) => !selectedKeys.has(`RESOLVER:${r.value}`))
      .filter((r) => !lowerSearch || r.label.toLowerCase().includes(lowerSearch))
  }, [resolverKeys, selectedKeys, term])

  return (
    <div className="space-y-3">
      {resolverKeys.length > 0 && (
        <div>
          <p className="text-xs text-muted-foreground mb-2">Suggested resolvers</p>
          <div className="flex flex-wrap gap-2">
            {resolverKeys
              .filter((key) => !selectedKeys.has(`RESOLVER:${key}`))
              .map((key) => (
                <Badge
                  key={key}
                  variant="outline"
                  className="flex cursor-pointer items-center gap-1.5 pr-2 pl-1 hover:border-primary/60"
                  onClick={() => onAdd({ type: 'RESOLVER', resolver_key: key })}
                >
                  <ResolverIcon />
                  <span>{formatResolverLabel(key)}</span>
                </Badge>
              ))}
          </div>
        </div>
      )}

      <div>
        <Label className="mb-2 block">Selected recipients</Label>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <div className="flex min-h-10 w-full cursor-pointer flex-wrap items-center gap-1.5 rounded-md border bg-input px-3 py-2 text-sm">
              {targets.length > 0 ? (
                targets.map((target) => {
                  const label =
                    target.type === 'USER'
                      ? userMap.get(target.id ?? '')?.displayName || getTargetLabel(target)
                      : target.type === 'GROUP'
                        ? groupMap.get(target.id ?? '')?.displayName || getTargetLabel(target)
                        : getTargetLabel(target)
                  return (
                    <Badge key={buildTargetKey(target)} variant="outline" className="flex items-center gap-1.5 pr-2 pl-1">
                      {target.type === 'RESOLVER' ? (
                        <ResolverIcon />
                      ) : target.type === 'GROUP' ? (
                        <Avatar entity={groupMap.get(target.id ?? '')} variant="small" />
                      ) : (
                        <Avatar entity={userMap.get(target.id ?? '') as User | undefined} variant="small" />
                      )}
                      <span>{label}</span>
                      <X
                        className="h-3 w-3 cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation()
                          onRemove(target)
                        }}
                      />
                    </Badge>
                  )
                })
              ) : (
                <span className="text-muted-foreground">Search and select recipients...</span>
              )}
            </div>
          </PopoverTrigger>
          <PopoverContent className="w-(--radix-popover-trigger-width) min-w-(--radix-popover-trigger-width) border bg-input! p-0" side="bottom" align="start" sideOffset={4}>
            <Command shouldFilter={false}>
              <CommandInput placeholder="Search users, groups, or resolvers..." value={searchText} onValueChange={setSearchText} searching={isSearching} />
              <CommandList>
                <CommandEmpty>{isSearching ? 'Searching...' : 'No results found.'}</CommandEmpty>

                {filteredUsers.length > 0 && (
                  <CommandGroup heading="Users">
                    {filteredUsers.map((option) => (
                      <CommandItem
                        key={option.value}
                        value={option.value}
                        onSelect={() => {
                          onAdd({ type: 'USER', id: option.value })
                          setSearchText('')
                        }}
                      >
                        <Avatar entity={userMap.get(option.value) as User | undefined} variant="small" />
                        <span className="ml-2">{option.label}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}

                {filteredGroups.length > 0 && (
                  <CommandGroup heading="Groups">
                    {filteredGroups.map((option) => (
                      <CommandItem
                        key={option.value}
                        value={option.value}
                        onSelect={() => {
                          onAdd({ type: 'GROUP', id: option.value })
                          setSearchText('')
                        }}
                      >
                        <Avatar entity={groupMap.get(option.value)} variant="small" />
                        <span className="ml-2">{option.label}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}

                {filteredResolvers.length > 0 && (
                  <CommandGroup heading="Resolvers">
                    {filteredResolvers.map((option) => (
                      <CommandItem
                        key={option.value}
                        value={option.value}
                        onSelect={() => {
                          onAdd({ type: 'RESOLVER', resolver_key: option.value })
                          setSearchText('')
                        }}
                      >
                        <ResolverIcon />
                        <span className="ml-2">{option.label}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        <FormMessage>{error}</FormMessage>
      </div>
    </div>
  )
}
