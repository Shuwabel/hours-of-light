import { NextResponse, type NextRequest } from 'next/server'
import { SESSION, validSession } from './lib/auth.ts'

export function proxy(request: NextRequest) {
  // Without a password this is the demo, which has nothing to protect.
  if (!process.env.APP_PASSWORD) return NextResponse.next()
  if (validSession(request.cookies.get(SESSION)?.value)) return NextResponse.next()
  return NextResponse.redirect(new URL('/login', request.url))
}

// Everything needs the login except the login itself, files without private data, and /api, which checks its own keys.
export const config = {
  matcher: ['/((?!login|api/|_next/static|_next/image|sw.js|icon.svg|apple-icon|manifest.webmanifest).*)'],
}
