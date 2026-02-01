-- Initial migration for Bitcoin News backend
-- Creates the news table with all required columns and indexes

-- Create news table
CREATE TABLE IF NOT EXISTS "news" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text NOT NULL,
	"content" text,
	"summary" text,
	"source" text NOT NULL,
	"original_url" text UNIQUE,
	"published_at" timestamptz,
	"collected_at" timestamptz DEFAULT now(),
	"posted_at" timestamptz,
	"created_at" timestamptz DEFAULT now(),
	"category" text,
	"impact_direction" text,
	"impact_strength" text,
	"impact_reasoning" text,
	"related_coins" text[]
);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS "idx_news_published_at" ON "news" ("published_at");
CREATE INDEX IF NOT EXISTS "idx_news_category" ON "news" ("category");
CREATE INDEX IF NOT EXISTS "idx_news_collected_at" ON "news" ("collected_at");

-- Add comments for documentation
COMMENT ON TABLE "news" IS 'Stores collected and processed cryptocurrency news items';
COMMENT ON COLUMN "news"."id" IS 'Primary key - UUID';
COMMENT ON COLUMN "news"."title" IS 'News headline';
COMMENT ON COLUMN "news"."content" IS 'Full article content';
COMMENT ON COLUMN "news"."summary" IS 'AI-generated summary';
COMMENT ON COLUMN "news"."source" IS 'Source website name';
COMMENT ON COLUMN "news"."original_url" IS 'Original article URL (unique)';
COMMENT ON COLUMN "news"."published_at" IS 'Publication timestamp from source';
COMMENT ON COLUMN "news"."collected_at" IS 'When the news was collected';
COMMENT ON COLUMN "news"."posted_at" IS 'When posted to Telegram';
COMMENT ON COLUMN "news"."created_at" IS 'Record creation timestamp';
COMMENT ON COLUMN "news"."category" IS 'News category (MARKET_UPDATE, REGULATORY, etc)';
COMMENT ON COLUMN "news"."impact_direction" IS 'Market impact: bullish/bearish/neutral';
COMMENT ON COLUMN "news"."impact_strength" IS 'Impact strength: high/medium/low';
COMMENT ON COLUMN "news"."impact_reasoning" IS 'AI reasoning for impact assessment';
COMMENT ON COLUMN "news"."related_coins" IS 'Array of related cryptocurrency symbols';
