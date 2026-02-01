'use client'

/**
 * Article Content Component
 *
 * Displays article content with:
 * - Intro text with 1.9 line height
 * - Section headings (28px, bold)
 * - Paragraphs with 1.8 line height
 * - Proper typography
 */
interface ArticleContentProps {
  content: string | null
}

export function ArticleContent({ content }: ArticleContentProps) {
  if (!content) {
    return (
      <div className="my-8 text-center text-muted-foreground">
        내용을 불러올 수 없습니다.
      </div>
    )
  }

  return (
    <article className="my-8">
      <div className="prose prose-slate dark:prose-invert max-w-none">
        {/* Intro text */}
        <p className="mb-6 text-lg leading-[1.9] text-foreground first-letter:text-5xl first-letter:font-bold first-letter:text-primary first-letter:float-left first-letter:mr-3 first-letter:mt-1">
          {content}
        </p>
      </div>
    </article>
  )
}

/**
 * Structured Article Content Component
 *
 * For structured content with sections and headings
 */
interface StructuredArticleContentProps {
  sections: Array<{
    heading?: string
    content: string
  }>
}

export function StructuredArticleContent({ sections }: StructuredArticleContentProps) {
  if (sections.length === 0) return null

  return (
    <article className="my-8 space-y-6">
      {sections.map((section, index) => (
        <div key={index} className="space-y-3">
          {/* Section Heading */}
          {section.heading && (
            <h2 className="text-2xl font-bold text-foreground md:text-[28px]">
              {section.heading}
            </h2>
          )}

          {/* Section Content */}
          <p className="leading-[1.8] text-muted-foreground">
            {section.content}
          </p>
        </div>
      ))}
    </article>
  )
}
