import 'server-only'
import { cookies } from 'next/headers'

const COOKIE = 'anytax_token'

export async function setAnytaxToken(token: string) {
  const jar = await cookies()
  jar.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 3600, // matches AnyTax access token TTL
    path: '/',
  })
}

export async function getAnytaxToken(): Promise<string | null> {
  const jar = await cookies()
  return jar.get(COOKIE)?.value ?? null
}
