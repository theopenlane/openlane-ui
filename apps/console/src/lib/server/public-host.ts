import 'server-only'
import { type LookupAddress } from 'node:dns'
import { lookup } from 'node:dns/promises'
import { BlockList } from 'node:net'

export type TPublicHostResult = 'public' | 'unreachable' | 'unknown'

const HOST_NOT_FOUND_CODES = new Set(['ENOTFOUND', 'ENODATA'])

const NON_PUBLIC_SUBNETS: ReadonlyArray<[string, number, 'ipv4' | 'ipv6']> = [
  ['0.0.0.0', 8, 'ipv4'],
  ['10.0.0.0', 8, 'ipv4'],
  ['100.64.0.0', 10, 'ipv4'],
  ['127.0.0.0', 8, 'ipv4'],
  ['169.254.0.0', 16, 'ipv4'],
  ['172.16.0.0', 12, 'ipv4'],
  ['192.0.0.0', 24, 'ipv4'],
  ['192.0.2.0', 24, 'ipv4'],
  ['192.88.99.0', 24, 'ipv4'],
  ['192.168.0.0', 16, 'ipv4'],
  ['198.18.0.0', 15, 'ipv4'],
  ['198.51.100.0', 24, 'ipv4'],
  ['203.0.113.0', 24, 'ipv4'],
  ['224.0.0.0', 4, 'ipv4'],
  ['240.0.0.0', 4, 'ipv4'],
  ['::', 128, 'ipv6'],
  ['::1', 128, 'ipv6'],
  ['64:ff9b::', 96, 'ipv6'],
  ['64:ff9b:1::', 48, 'ipv6'],
  ['100::', 64, 'ipv6'],
  ['2001::', 23, 'ipv6'],
  ['2001:db8::', 32, 'ipv6'],
  ['2002::', 16, 'ipv6'],
  ['fc00::', 7, 'ipv6'],
  ['fe80::', 10, 'ipv6'],
  ['ff00::', 8, 'ipv6'],
]

const nonPublicAddresses = new BlockList()
NON_PUBLIC_SUBNETS.forEach(([network, prefix, type]) => nonPublicAddresses.addSubnet(network, prefix, type))

const isPublicAddress = ({ address, family }: LookupAddress) => !nonPublicAddresses.check(address, family === 6 ? 'ipv6' : 'ipv4')

const isHostNotFound = (error: unknown) => error instanceof Error && 'code' in error && typeof error.code === 'string' && HOST_NOT_FOUND_CODES.has(error.code)

const lookupFamily = async (hostname: string, family: 4 | 6): Promise<LookupAddress[]> => {
  try {
    return await lookup(hostname, { all: true, family })
  } catch (error) {
    if (isHostNotFound(error)) return []
    throw error
  }
}

export const resolvePublicHost = async (hostname: string): Promise<TPublicHostResult> => {
  try {
    const addresses = (await Promise.all([lookupFamily(hostname, 4), lookupFamily(hostname, 6)])).flat()
    return addresses.length > 0 && addresses.every(isPublicAddress) ? 'public' : 'unreachable'
  } catch (error) {
    console.warn('[public-host] lookup failed:', hostname, error)
    return 'unknown'
  }
}
