import type { NextConfig } from 'next'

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
        ],
      },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ]
  },
}

export default config
