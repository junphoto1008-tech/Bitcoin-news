import { Header } from '@/components/header'
import { HeroSection } from '@/components/hero'
import { SearchBar } from '@/components/search-bar'
import { CategoryFilter } from '@/components/category-filter'
import { QuickLinks } from '@/components/quick-links'
import { Footer } from '@/components/footer'
import { NewsList } from '@/components/news-list'

export const dynamic = 'force-dynamic'

/**
 * Home Page
 *
 * Main page layout with:
 * - Header with logo and navigation
 * - Hero section for featured news
 * - Search and category filter
 * - Quick links to summary and categories
 * - News grid
 * - Footer
 */
export default function HomePage() {
  return (
    <div className="min-h-screen">
      <Header />

      <main className="container pb-12">
        {/* Hero Section */}
        <section className="my-8">
          <HeroSection />
        </section>

        {/* Search and Filter */}
        <section className="my-8 flex flex-col gap-4 md:flex-row">
          <div className="flex-1">
            <SearchBar />
          </div>
          <CategoryFilter />
        </section>

        {/* Quick Links */}
        <QuickLinks />

        {/* News Grid */}
        <section>
          <NewsList />
        </section>
      </main>

      <Footer />
    </div>
  )
}
