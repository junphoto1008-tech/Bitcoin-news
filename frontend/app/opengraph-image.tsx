import { ImageResponse } from 'next/og'

export const size = {
  width: 1200,
  height: 630,
}

export const contentType = 'image/png'

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          fontSize: 128,
          background: 'linear-gradient(to bottom right, #000, #333)',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
        }}
      >
        <div style={{ fontWeight: 'bold', marginBottom: 20 }}>
          Crypto News Hub
        </div>
        <div style={{ fontSize: 48, opacity: 0.8 }}>
          비트코인 뉴스
        </div>
      </div>
    ),
    {
      ...size,
    }
  )
}
