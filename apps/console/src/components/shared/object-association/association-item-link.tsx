'use client'

import React from 'react'
import { Link } from '@/components/shared/link/link'
import ObjectSheetLink from '@/components/shared/object-sheet-link/object-sheet-link'
import { useOpenObjectSheet } from '@/providers/sheet-navigation-provider'
import { controlOrSubcontrolHref, getHrefForObjectType } from '@/utils/getHrefForObjectType'
import { isOneOf } from '@/utils/type-guards'
import { type TAssociationItem } from './association-items'
import { ObjectAssociationNodeEnum } from './types/object-association-types'

const isObjectAssociationNode = isOneOf(Object.values(ObjectAssociationNodeEnum))

type TAssociationItemLinkProps = {
  item: TAssociationItem
  interactive?: boolean
}

const AssociationItemLink: React.FC<TAssociationItemLinkProps> = ({ item, interactive = true }) => {
  const openObjectSheet = useOpenObjectSheet()

  if (!interactive) return <span>{item.name}</span>

  if (item.kind === ObjectAssociationNodeEnum.SUBCONTROL) {
    return item.parentControlId ? <Link href={controlOrSubcontrolHref({ id: item.id, parentControlId: item.parentControlId })}>{item.name}</Link> : <span>{item.name}</span>
  }

  if (isObjectAssociationNode(item.kind)) {
    return <ObjectSheetLink id={item.id} kind={item.kind} label={item.name} onOpenSheet={openObjectSheet} />
  }

  const href = getHrefForObjectType(item.kind, { id: item.id })
  return href ? <Link href={href}>{item.name}</Link> : <span>{item.name}</span>
}

export default AssociationItemLink
