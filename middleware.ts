import { NextRequest, NextResponse } from 'next/server'
import { decrypt } from '@/lib/session-edge'

/**
 * One demo session covers both portals. Signed-out visitors of any protected
 * page are sent to the single sign-in with a `next` parameter, so after login
 * they land where they were headed.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // The landing page is public for everyone — signed in or not.
  if (pathname === '/') {
    return NextResponse.next()
  }

  const isLogin = pathname.startsWith('/login')

  const token = request.cookies.get('session')?.value
  const session = token ? await decrypt(token) : null

  if (!session && !isLogin) {
    const login = new URL('/login', request.url)
    // Keep the query string: the AnyTax return URL arrives with parameters.
    login.searchParams.set('next', pathname + request.nextUrl.search)
    return NextResponse.redirect(login)
  }

  if (session && isLogin) {
    const next = request.nextUrl.searchParams.get('next')
    const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/'
    return NextResponse.redirect(new URL(safeNext, request.url))
  }

  return NextResponse.next()
}

export const config = {
  // Skip Next internals and the static assets in /public (icons, logos) —
  // they must load on public pages such as the landing and login screens.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icons/|anytax_logo_).*)'],
}
