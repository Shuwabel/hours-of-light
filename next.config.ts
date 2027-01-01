import type { NextConfig } from 'next'

// Pages are kept ready-made, so their inline scripts cannot carry a one-time code; everything else is closed.
const CONTENT = [
  "default-src 'self'", `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`, "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ')

const config: NextConfig = {
  serverExternalPackages: ['@electric-sql/pglite', 'pg', 'web-push'],
  poweredByHeader: false,
  // The pages read the place list and the figures from files.
  outputFileTracingIncludes: { '/**': ['./data/*'] },
  async redirects() {
    return ['history', 'settings'].map((page) => ({ source: `/${page}`, destination: `/my/${page}`, permanent: false }))
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'same-origin' },
          { key: 'Content-Security-Policy', value: CONTENT },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
        ],
      },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ]
  },
}

export default config
