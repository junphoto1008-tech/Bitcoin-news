import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { cn } from '@/lib/utils'
import { ThemeProvider } from '@/components/theme-provider'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: '비트코인 뉴스 - Crypto News Hub',
  description: '최신 암호화폐 뉴스, 시장 분석, 투자 인사이트를 제공합니다.',
  keywords: ['비트코인', '암호화폐', '블록체인', '뉴스', '시장 분석'],
  authors: [{ name: 'Crypto News Hub' }],
  openGraph: {
    title: '비트코인 뉴스 - Crypto News Hub',
    description: '최신 암호화폐 뉴스, 시장 분석, 투자 인사이트를 제공합니다.',
    type: 'website',
    locale: 'ko_KR',
  },
  twitter: {
    card: 'summary_large_image',
    title: '비트코인 뉴스 - Crypto News Hub',
    description: '최신 암호화폐 뉴스, 시장 분석, 투자 인사이트를 제공합니다.',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="/highlight.css" />
      </head>
      <body className={cn(inter.className, 'min-h-screen antialiased')}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <div className="flex min-h-screen flex-col">
            <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
              <div className="container flex h-16 items-center justify-between">
                <a href="/" className="flex items-center space-x-2">
                  <span className="text-xl font-bold">Crypto News</span>
                </a>
                <nav className="flex items-center space-x-6">
                  <a
                    href="/"
                    className="text-sm font-medium transition-colors hover:text-primary"
                  >
                    홈
                  </a>
                  <a
                    href="/categories"
                    className="text-sm font-medium transition-colors hover:text-primary"
                  >
                    카테고리
                  </a>
                  <a
                    href="/summary"
                    className="text-sm font-medium transition-colors hover:text-primary"
                  >
                    요약
                  </a>
                </nav>
              </div>
            </header>
            <main className="flex-1">{children}</main>
            <footer className="border-t py-6 md:py-8">
              <div className="container flex flex-col items-center justify-between gap-4 md:flex-row">
                <p className="text-sm text-muted-foreground">
                  © 2026 Crypto News Hub. All rights reserved.
                </p>
                <div className="flex gap-4 text-sm text-muted-foreground">
                  <a href="/about" className="hover:text-foreground">
                    소개
                  </a>
                  <a href="/privacy" className="hover:text-foreground">
                    개인정보
                  </a>
                </div>
              </div>
            </footer>
          </div>
        </ThemeProvider>
      </body>
    </html>
  )
}
