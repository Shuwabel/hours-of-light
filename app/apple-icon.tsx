import { ImageResponse } from 'next/og'

export const size = { width: 512, height: 512 }
export const contentType = 'image/png'

const slats: [number, number][] = [[0, 1], [0, 0.56], [0.44, 1], [0, 1]]

export default function Icon() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 18, background: '#1d4a3c' }}>
      {slats.map(([from, to], i) => (
        <div key={i} style={{ display: 'flex', width: 288, height: 62, borderRadius: 12, background: '#0f2c24' }}>
          <div style={{ marginLeft: from * 288, width: (to - from) * 288, height: 62, borderRadius: 12, background: '#f4b63a' }} />
        </div>
      ))}
    </div>,
    size,
  )
}
