import { Hono } from 'hono';
import { z } from 'zod';
import { db } from '../db/client.js';
import { news } from '../db/schema.js';
import { desc, eq, and, gte, lte, sql, isNull } from 'drizzle-orm';
import { createLogger } from '../lib/logger.js';
import { NewsCollector } from '../services/news-collector.service.js';
import { AISummaryService } from '../services/ai-summary.service.js';
import { NewsAggregatorService } from '../services/news-aggregator.service.js';
import { CryptoNewsAPI } from '../services/sources/crypto-news-api.service.js';
import { CoinMarketCapNews } from '../services/sources/coinmarketcap-news.service.js';
import { RSSNewsParser } from '../services/sources/rss-parser.service.js';
import { config } from '../lib/env.js';
import type { NewsFilter, PaginationParams } from '../types/news.js';

const logger = createLogger('NewsRoutes');
const app = new Hono();

// Initialize aggregator
let aggregator: NewsAggregatorService | null = null;

function getAggregator() {
  if (!aggregator) {
    aggregator = new NewsAggregatorService({
      enableAI: true,
      enableBlog: true,
      enableTelegram: !!config.TELEGRAM_BOT_TOKEN,
      enableVolumeMonitor: false,
    });
  }
  return aggregator;
}

/**
 * Validation schemas
 */
const paginationSchema = z.object({
  page: z.string().optional().default('1').transform(Number),
  limit: z.string().optional().default('20').transform(Number),
});

const newsFilterSchema = z.object({
  coin: z.string().optional(),
  category: z.enum(['market', 'exchange', 'regulation', 'defi', 'nft', 'technology', 'security']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

/**
 * GET /api/news
 *
 * Get paginated list of news with optional filters
 */
app.get('/api/news', async (c) => {
  try {
    // Parse pagination parameters
    const pagination = paginationSchema.parse({
      page: c.req.query('page'),
      limit: c.req.query('limit'),
    });

    // Parse filter parameters
    const filters = newsFilterSchema.parse({
      coin: c.req.query('coin'),
      category: c.req.query('category'),
      startDate: c.req.query('startDate'),
      endDate: c.req.query('endDate'),
    });

    logger.info('Fetching news list', { pagination, filters });

    // Build query conditions
    const conditions = [];

    if (filters.category) {
      conditions.push(eq(news.category, filters.category));
    }

    if (filters.coin) {
      conditions.push(sql`${news.relatedCoins} @> ARRAY[${filters.coin}]`);
    }

    if (filters.startDate) {
      conditions.push(gte(news.publishedAt, new Date(filters.startDate)));
    }

    if (filters.endDate) {
      conditions.push(lte(news.publishedAt, new Date(filters.endDate)));
    }

    // Build where clause
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Get total count
    const totalResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(news)
      .where(whereClause);

    const total = totalResult[0]?.count || 0;

    // Fetch news with pagination
    const newsList = await db
      .select()
      .from(news)
      .where(whereClause)
      .orderBy(desc(news.publishedAt))
      .limit(pagination.limit)
      .offset((pagination.page - 1) * pagination.limit);

    const totalPages = Math.ceil(total / pagination.limit);

    logger.info('News list fetched successfully', {
      count: newsList.length,
      total,
      page: pagination.page,
    });

    return c.json({
      data: newsList,
      pagination: {
        total,
        page: pagination.page,
        limit: pagination.limit,
        totalPages,
      },
    });
  } catch (error) {
    logger.error('Error fetching news list', error);
    return c.json({ error: 'Failed to fetch news list' }, 500);
  }
});

/**
 * GET /api/news/:id
 *
 * Get single news item by ID
 */
app.get('/api/news/:id', async (c) => {
  try {
    const id = c.req.param('id');

    logger.info('Fetching news item', { id });

    const newsItem = await db
      .select()
      .from(news)
      .where(eq(news.id, id))
      .limit(1);

    if (newsItem.length === 0) {
      return c.json({ error: 'News not found' }, 404);
    }

    logger.info('News item fetched successfully', { id });

    return c.json(newsItem[0]);
  } catch (error) {
    logger.error('Error fetching news item', error);
    return c.json({ error: 'Failed to fetch news item' }, 500);
  }
});

/**
 * POST /api/news/collect
 *
 * Trigger news collection (for testing/cron jobs)
 */
app.post('/api/news/collect', async (c) => {
  try {
    logger.info('News collection triggered');

    const collector = new NewsCollector();
    const sources = [];

    // Add CryptoNewsAPI (always available)
    sources.push({
      name: 'CryptoNewsAPI',
      fetch: () => new CryptoNewsAPI().fetch(20),
    });

    // Add CoinMarketCap if API key is configured
    if (config.COINMARKETCAP_API_KEY) {
      sources.push({
        name: 'CoinMarketCap',
        fetch: () => new CoinMarketCapNews({ apiKey: config.COINMARKETCAP_API_KEY! }).fetch(20),
      });
    }

    // Add RSS feeds
    const rssParser = new RSSNewsParser();
    sources.push({
      name: 'RSS-Feeds',
      fetch: () => rssParser.fetch(),
    });

    const result = await collector.collectFromMultipleSources(sources);

    logger.info('News collection complete', result as unknown as Record<string, unknown>);

    return c.json(result);
  } catch (error) {
    logger.error('Error in news collection', error);
    return c.json({ error: 'News collection failed' }, 500);
  }
});

/**
 * POST /api/news/aggregate
 *
 * Run complete aggregation pipeline (Phase 2)
 */
app.post('/api/news/aggregate', async (c) => {
  try {
    logger.info('News aggregation triggered');

    const aggregator = getAggregator();
    const result = await aggregator.aggregate();

    logger.info('News aggregation complete', {
      totalCollected: result.totalCollected,
      newItems: result.newItems,
      summarized: result.summarized,
      blogPostsCreated: result.blogPostsCreated,
      notificationsSent: result.notificationsSent,
      volumeSurges: result.volumeSurges,
    });

    return c.json(result);
  } catch (error) {
    logger.error('Error in news aggregation', error);
    return c.json({ error: 'News aggregation failed' }, 500);
  }
});

/**
 * POST /api/news/blog/generate
 *
 * Generate blog posts for unposted news or daily/weekly summaries
 *
 * Query params:
 *   - type: "recent" | "daily" | "weekly" (default: "recent")
 *   - hours: number of hours for recent posts (default: 24)
 *   - limit: max posts for recent generation (default: 10)
 *   - date: target date for daily/weekly (ISO 8601 format, default: today)
 */
app.post('/api/news/blog/generate', async (c) => {
  try {
    const type = c.req.query('type') || 'recent';

    logger.info('Blog post generation requested', { type });

    const aggregator = getAggregator();
    const blogGenerator = aggregator.getBlogGenerator();

    if (!blogGenerator) {
      return c.json({ error: 'Blog generator not enabled' }, 400);
    }

    let result: {
      generated?: number;
      files?: string[];
      type?: string;
      date?: string;
      filepath?: string;
    };

    switch (type) {
      case 'daily': {
        const dateParam = c.req.query('date');
        const targetDate = dateParam ? new Date(dateParam) : new Date();
        const filepath = await blogGenerator.generateDailySummary(targetDate);
        result = {
          type: 'daily',
          date: targetDate.toISOString().split('T')[0],
          filepath,
        };
        logger.info('Daily summary generated', { filepath });
        break;
      }

      case 'weekly': {
        const dateParam = c.req.query('date');
        const targetDate = dateParam ? new Date(dateParam) : new Date();
        const filepath = await blogGenerator.generateWeeklySummary(targetDate);
        result = {
          type: 'weekly',
          date: targetDate.toISOString().split('T')[0],
          filepath,
        };
        logger.info('Weekly summary generated', { filepath });
        break;
      }

      case 'recent':
      default: {
        const hours = c.req.query('hours')
          ? parseInt(c.req.query('hours')!)
          : 24;
        const limit = c.req.query('limit')
          ? parseInt(c.req.query('limit')!)
          : 10;

        const files = await blogGenerator.generateRecentPosts(hours, limit);
        result = {
          type: 'recent',
          generated: files.length,
          files,
        };
        logger.info('Recent blog posts generated', { count: files.length });
        break;
      }
    }

    return c.json(result);
  } catch (error) {
    logger.error('Error generating blog posts', error);
    const errorMsg = error instanceof Error ? error.message : 'Failed to generate blog posts';
    return c.json({ error: errorMsg }, 500);
  }
});

/**
 * GET /api/news/status
 *
 * Get aggregation service status
 */
app.get('/api/news/status', async (c) => {
  try {
    const aggregator = getAggregator();
    const status = aggregator.getStatus();
    const volumeMonitor = aggregator.getVolumeMonitor();

    return c.json({
      ...status,
      volumeMonitor: volumeMonitor?.getStatus() || null,
    });
  } catch (error) {
    logger.error('Error fetching status', error);
    return c.json({ error: 'Failed to fetch status' }, 500);
  }
});

/**
 * POST /api/news/volume/start
 *
 * Start volume monitoring
 */
app.post('/api/news/volume/start', async (c) => {
  try {
    const aggregator = getAggregator();
    aggregator.startVolumeMonitor();

    logger.info('Volume monitoring started');

    return c.json({ message: 'Volume monitoring started' });
  } catch (error) {
    logger.error('Error starting volume monitoring', error);
    return c.json({ error: 'Failed to start volume monitoring' }, 500);
  }
});

/**
 * POST /api/news/volume/stop
 *
 * Stop volume monitoring
 */
app.post('/api/news/volume/stop', async (c) => {
  try {
    const aggregator = getAggregator();
    aggregator.stopVolumeMonitor();

    logger.info('Volume monitoring stopped');

    return c.json({ message: 'Volume monitoring stopped' });
  } catch (error) {
    logger.error('Error stopping volume monitoring', error);
    return c.json({ error: 'Failed to stop volume monitoring' }, 500);
  }
});

/**
 * POST /api/news/summarize/:id
 *
 * Generate AI summary for a news item
 */
app.post('/api/news/summarize/:id', async (c) => {
  try {
    const id = c.req.param('id');

    logger.info('AI summary generation requested', { id });

    // Fetch news item
    const newsItem = await db
      .select()
      .from(news)
      .where(eq(news.id, id))
      .limit(1);

    if (newsItem.length === 0) {
      return c.json({ error: 'News not found' }, 404);
    }

    const item = newsItem[0];

    // Check if already summarized
    if (item.summary) {
      return c.json({
        summary: item.summary,
        relatedCoins: item.relatedCoins,
        category: item.category,
        message: 'Already summarized',
      });
    }

    // Generate summary
    const aiService = new AISummaryService();
    const result = await aiService.generateSummary(item.title, item.content);

    // Update news item with summary
    await db
      .update(news)
      .set({
        summary: result.summary,
        relatedCoins: result.relatedCoins,
        category: result.category,
      })
      .where(eq(news.id, id));

    logger.info('AI summary generated and saved', { id });

    return c.json(result);
  } catch (error) {
    logger.error('Error generating AI summary', error);
    return c.json({ error: 'Failed to generate summary' }, 500);
  }
});

/**
 * GET /api/news/summary
 *
 * Get daily/weekly news summary
 */
app.get('/api/news/summary', async (c) => {
  try {
    const period = c.req.query('period') || 'daily';

    logger.info('Fetching news summary', { period });

    // Calculate date range
    const now = new Date();
    const startDate = new Date();

    if (period === 'daily') {
      startDate.setHours(now.getHours() - 24);
    } else if (period === 'weekly') {
      startDate.setDate(now.getDate() - 7);
    } else {
      return c.json({ error: 'Invalid period. Use "daily" or "weekly"' }, 400);
    }

    // Fetch top news for the period
    const topNews = await db
      .select()
      .from(news)
      .where(gte(news.publishedAt, startDate))
      .orderBy(desc(news.publishedAt))
      .limit(10);

    // Calculate market impact stats
    const impactStats = await db
      .select({
        direction: news.impactDirection,
        count: sql<number>`count(*)::int`,
      })
      .from(news)
      .where(gte(news.publishedAt, startDate))
      .groupBy(news.impactDirection);

    // Get top coins using Drizzle query
    const allNews = await db
      .select({
        relatedCoins: news.relatedCoins,
      })
      .from(news)
      .where(gte(news.publishedAt, startDate));

    // Count coin occurrences
    const coinCounts = new Map<string, number>();
    for (const item of allNews) {
      if (item.relatedCoins && Array.isArray(item.relatedCoins)) {
        for (const coin of item.relatedCoins) {
          coinCounts.set(coin, (coinCounts.get(coin) || 0) + 1);
        }
      }
    }

    const topCoins = Array.from(coinCounts.entries())
      .map(([coin, count]) => ({ coin, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    logger.info('News summary fetched successfully', { period });

    return c.json({
      period,
      startDate,
      endDate: now,
      topNews,
      marketImpact: {
        bullish: impactStats.find((s) => s.direction === 'bullish')?.count || 0,
        bearish: impactStats.find((s) => s.direction === 'bearish')?.count || 0,
        neutral: impactStats.find((s) => s.direction === 'neutral')?.count || 0,
      },
      topCoins,
    });
  } catch (error) {
    logger.error('Error fetching news summary', error);
    return c.json({ error: 'Failed to fetch news summary' }, 500);
  }
});

export default app;
