'use client'

import React, { useState, useRef } from 'react'
import { Popover, PopoverTrigger, PopoverContent } from '@theopenlane/ui/popover'
import { Avatar } from '@/components/shared/avatar/avatar'

interface AvatarListData {
  id: string
  avatarLocalFileID?: string | null
  avatarRemoteURL?: string | null
  displayName?: string
}

interface AvatarListProps {
  data: AvatarListData[]
  max?: number
}

const AvatarList = ({ data, max = 10 }: AvatarListProps) => {
  const visibleAvatars = data.slice(0, max)
  const hiddenAvatars = data.slice(max)
  const hiddenCount = hiddenAvatars.length
  const [isOpen, setIsOpen] = useState(false)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  const handleMouseEnter = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setIsOpen(true)
  }

  const handleMouseLeave = () => {
    timerRef.current = setTimeout(() => {
      setIsOpen(false)
    }, 100)
  }

  return (
    <div className="relative flex">
      {visibleAvatars.map((item, index) => (
        <Avatar key={item.id} entity={item} className={`w-[30px] h-[30px] border border-white bg-white ${index !== 0 ? '-ml-2' : ''}`} />
      ))}

      {hiddenCount > 0 && (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
            <div className=" z-10 w-[30px] h-[30px] border -ml-2 rounded-full flex items-center justify-center text-xs bg-white cursor-pointer">
              <span>+{hiddenCount}</span>
            </div>
          </PopoverTrigger>

          <PopoverContent onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} className="max-h-80 w-60 p-0">
            {hiddenAvatars.map((item, index) => (
              <div key={item.id} className={`flex items-center gap-2 p-2 ${index !== hiddenAvatars.length - 1 ? 'border-b' : ''}`}>
                <Avatar entity={item} className="w-5 h-5" />
                <span className="text-sm">{item.displayName}</span>
              </div>
            ))}
          </PopoverContent>
        </Popover>
      )}
    </div>
  )
}

export default AvatarList
