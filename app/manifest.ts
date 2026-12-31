import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Up NEPA',
    short_name: 'Up NEPA',
    start_url: '/',
    display: 'standalone',
    background_color: '#dbe5da',
    theme_color: '#dbe5da',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/apple-icon', sizes: '512x512', type: 'image/png' },
    ],
  }
}
