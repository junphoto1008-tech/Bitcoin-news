'use client'

import Link from 'next/link'
import { ThemeToggle } from '@/components/theme-toggle'

/**
 * Header Component
 *
 * Bitcoin-themed header with:
 * - Logo with Bitcoin icon
 * - Navigation menu
 * - Search bar
 * - Theme toggle button
 */
export function Header() {
  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container py-6">
        {/* Logo and Theme Toggle */}
        <div className="mb-6 flex items-start justify-between">
          <Link href="/" className="group flex items-center gap-3">
            {/* Bitcoin Logo */}
            <svg
              width="40"
              height="40"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="flex-shrink-0 text-primary"
            >
              <circle cx="16" cy="16" r="16" fill="currentColor" />
              <path
                d="M23.189 14.02c.314-2.096-1.283-3.223-3.465-3.975l.708-2.84-1.728-.43-.69 2.765c-.454-.114-.922-.22-1.385-.326l.695-2.783L15.596 6l-.708 2.839c-.376-.086-.746-.17-1.104-.26l.002-.009-2.384-.595-.46 1.846s1.283.294 1.256.312c.7.175.826.638.805 1.006l-.806 3.235c.048.012.11.03.18.057l-.183-.045-1.13 4.532c-.086.212-.303.531-.793.41.028.028-1.256-.313-1.256-.313l-.858 1.978 2.25.562c.418.105.829.213 1.235.317l-.715 2.872 1.727.43.708-2.84c.472.127.93.245 1.378.357l-.706 2.828 1.728.43.715-2.866c2.948.558 5.164.333 6.097-2.333.752-2.146-.037-3.385-1.602-4.195 1.139-.262 1.997-1.02 2.227-2.58zm-3.88 5.62c-.536 2.147-4.148.987-5.32.696l.95-3.805c1.173.293 4.924.872 4.37 3.109zm.535-5.651c-.488 1.956-3.494.96-4.476.717l.86-3.45c.983.245 4.147.703 3.616 2.733z"
                fill="white"
              />
            </svg>
            <div className="flex flex-col">
              <h1 className="text-3xl font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
                비트코인 뉴스
              </h1>
              <p className="text-sm text-muted-foreground">
                최신 암호화폐 뉴스와 시장 동향을 한눈에
              </p>
            </div>
          </Link>
          <ThemeToggle />
        </div>

        {/* Navigation */}
        <nav className="mb-6 hidden items-center gap-12 md:flex">
          <Link
            href="/"
            className="text-sm font-medium text-foreground transition-colors hover:text-primary"
          >
            홈
          </Link>
          <Link
            href="/categories"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            카테고리
          </Link>
          <Link
            href="/summary"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            요약
          </Link>
        </nav>
      </div>
    </header>
  )
}
