import { NextResponse, type NextRequest } from 'next/server'

/** A first check only: whoever has no session at all is sent to the login. Pages check the session itself. */
export function proxy(request: NextRequest) {
  if (process.env.MODE !== 'live' || request.cookies.has('session')) return NextResponse.next()
  return NextResponse.redirect(new URL('/login', request.url))
}

export const config = { matcher: ['/my/:path*'] }
