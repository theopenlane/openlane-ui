import 'server-only'
import { cookies } from 'next/headers'
import { type Session } from 'next-auth'
import { getToken } from 'next-auth/jwt'
import { sessionCookieName } from '@repo/dally/auth'
import { auth } from '@/lib/auth/auth'
import { ACCESS_EXPIRY_MARGIN_MS, tokenExpiresAt } from '@/lib/auth/utils/token-claims'

export type TCoreCredentials = { accessToken: string; sessionCookie: string }

export type TServerCredentials = TCoreCredentials & { session: Session }

export const coreCredentialHeaders = ({ accessToken, sessionCookie }: TCoreCredentials) => ({
  Authorization: `Bearer ${accessToken}`,
  Cookie: `${sessionCookieName}=${sessionCookie}`,
})

export const getServerCredentials = async (): Promise<TServerCredentials | null> => {
  const [session, cookieStore] = await Promise.all([auth(), cookies()])
  const accessToken = session?.user?.accessToken
  const sessionCookie = cookieStore.get(sessionCookieName as string)?.value

  if (!session || !accessToken || !sessionCookie) {
    return null
  }

  return { session, accessToken, sessionCookie }
}

const readAccessToken = async (request: Request): Promise<string | null> => {
  const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET
  const token = (await getToken({ req: request, secret, secureCookie: true })) ?? (await getToken({ req: request, secret, secureCookie: false }))
  return typeof token?.accessToken === 'string' ? token.accessToken : null
}

export const getUnrefreshedCredentials = async (request: Request): Promise<TCoreCredentials | null> => {
  const [accessToken, cookieStore] = await Promise.all([readAccessToken(request), cookies()])
  const sessionCookie = cookieStore.get(sessionCookieName as string)?.value
  const isAccessTokenValid = (tokenExpiresAt(accessToken) ?? 0) > Date.now() + ACCESS_EXPIRY_MARGIN_MS

  return accessToken && sessionCookie && isAccessTokenValid ? { accessToken, sessionCookie } : null
}
