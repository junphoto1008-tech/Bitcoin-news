import type { Metadata } from 'next'
import './globals.css'
import { cn } from '@/lib/utils'
import { ThemeProvider } from '@/components/theme-provider'
import { paperlogy, notoSansKR } from './fonts'

/**
 * Root Layout Component
 *
 * Typography:
 * - Outfit: Modern sans-serif for English content
 * - Noto Sans KR: Korean font for CJK characters
 * - System fonts as fallback
 *
 * Theme: Dark mode is set as default for the crypto news platform.
 */

export const metadata: Metadata = {
  title: '비트코인 뉴스 - 최신 암호화폐 뉴스와 시장 동향',
  description: '최신 암호화폐 뉴스, 시장 분석, 투자 인사이트를 제공합니다.',
  keywords: ['비트코인', '암호화폐', '블록체인', '뉴스', '시장 분석', 'BTC', '이더리움'],
  authors: [{ name: 'Bitcoin News' }],
  creator: 'Bitcoin News',
  publisher: 'Bitcoin News',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://bitcoinnews.com'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: '비트코인 뉴스 - 최신 암호화폐 뉴스와 시장 동향',
    description: '최신 암호화폐 뉴스, 시장 분석, 투자 인사이트를 제공합니다.',
    type: 'website',
    locale: 'ko_KR',
    siteName: '비트코인 뉴스',
  },
  twitter: {
    card: 'summary_large_image',
    title: '비트코인 뉴스 - 최신 암호화폐 뉴스와 시장 동향',
    description: '최신 암호화폐 뉴스, 시장 분석, 투자 인사이트를 제공합니다.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'google-site-verification-code',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="ko"
      className={cn(paperlogy.variable, notoSansKR.variable)}
      suppressHydrationWarning
    >
      <head>
        <link rel="stylesheet" href="/highlight.css" />
        {/* Preconnect to external domains */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className={cn('min-h-screen antialiased font-sans')}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange={false}
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
