import { pgTable, uuid, text, timestamp, boolean, index } from 'drizzle-orm/pg-core';

/**
 * News table schema
 *
 * Stores collected and processed cryptocurrency news items.
 */
export const news = pgTable(
  'news',
  {
    // Primary key
    id: uuid('id').defaultRandom().primaryKey(),

    // Content fields
    title: text('title').notNull(),
    content: text('content'),
    summary: text('summary'),

    // Source information
    source: text('source').notNull(),
    originalUrl: text('original_url').unique(),

    // Timestamps
    publishedAt: timestamp('published_at', { withTimezone: true }),
    collectedAt: timestamp('collected_at', { withTimezone: true }).defaultNow(),
    postedAt: timestamp('posted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),

    // AI-generated fields
    category: text('category'), // NewsCategory enum as string

    // Impact analysis (JSON stored as text)
    impactDirection: text('impact_direction'), // 'bullish' | 'bearish' | 'neutral'
    impactStrength: text('impact_strength'),   // 'high' | 'medium' | 'low'
    impactReasoning: text('impact_reasoning'),

    // Related coin symbols (array)
    relatedCoins: text('related_coins').array(),
  },
  (table) => ({
    // Indexes for common queries
    publishedAtIdx: index('idx_news_published_at').on(table.publishedAt),
    categoryIdx: index('idx_news_category').on(table.category),
    collectedAtIdx: index('idx_news_collected_at').on(table.collectedAt),
  })
);

/**
 * Type exports
 */
export type NewsTable = typeof news.$inferSelect;
export type NewNews = typeof news.$inferInsert;
