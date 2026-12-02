import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { COOKIE_NAME, verifySession } from '@/lib/auth'
import { hasPortalSession, portalLoginUrl } from '@/lib/portal-auth'

export const config = {
  matcher: ['/((?!login|api/auth|_next|favicon.ico).*)'],
}

export async function middleware(req: NextRequest) {
  const cookie = req.cookies.get(COOKIE_NAME)?.value
  const ok = await verifySession(cookie)
  if (ok) return NextResponse.next()
  if (await hasPortalSession(req)) return NextResponse.next()
  if (req.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const portal = portalLoginUrl(req)
  if (portal) return NextResponse.redirect(portal)
  const url = req.nextUrl.clone()
  url.pathname = '/login'
  return NextResponse.redirect(url)
}
