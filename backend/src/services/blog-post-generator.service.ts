/**
 * Blog Post Generator Service
 *
 * Generates MDX files with frontmatter for blog posts.
 * Automatically creates properly formatted blog content with metadata.
 * Also supports daily and weekly summary blog post generation.
 */

import { createLogger } from '../lib/logger.js';
import { db } from '../db/client.js';
import { news } from '../db/schema.js';
import { eq, desc, and, gte, sql, or } from 'drizzle-orm';
import { promises as fs } from 'fs';
import path from 'path';
import { AISummaryService } from './ai-summary.service.js';

const logger = createLogger('BlogPostGenerator');

/**
 * Blog post frontmatter structure
 */
export interface BlogFrontmatter {
  title: string;
  description: string;
  date: string;
  category: string;
  tags: string[];
  relatedCoins: string[];
  originalUrl: string;
  source: string;
  author?: string;
  draft?: boolean;
}

/**
 * Blog post content structure
 */
export interface BlogPostContent {
  frontmatter: BlogFrontmatter;
  body: string;
}

/**
 * Blog post generator options
 */
export interface BlogPostGeneratorOptions {
  outputDir: string;
  author?: string;
  defaultDraft?: boolean;
  summaryLength?: number;
}

/**
 * Blog Post Generator Service
 *
 * Generates MDX files for blog posts from news items.
 * Creates frontmatter with proper metadata and formatted content.
 */
export class BlogPostGenerator {
  private outputDir: string;
  private author: string;
  private defaultDraft: boolean;
  private summaryLength: number;

  constructor(options: BlogPostGeneratorOptions) {
    this.outputDir = options.outputDir;
    this.author = options.author || 'Bitcoin News Bot';
    this.defaultDraft = options.defaultDraft ?? true;
    this.summaryLength = options.summaryLength || 3;

    this.ensureOutputDir();
  }

  /**
   * Ensure output directory exists
   */
  private async ensureOutputDir(): Promise<void> {
    try {
      await fs.mkdir(this.outputDir, { recursive: true });
      logger.info('Output directory ensured', { dir: this.outputDir });
    } catch (error) {
      logger.error('Failed to create output directory', error, { dir: this.outputDir });
      throw error;
    }
  }

  /**
   * Generate blog post from news ID
   *
   * @param newsId - UUID of the news item
   * @returns File path of the generated MDX file
   */
  async generateFromNewsId(newsId: string): Promise<string> {
    try {
      logger.info('Generating blog post from news ID', { newsId });

      // Fetch news item from database
      const newsItems = await db
        .select()
        .from(news)
        .where(eq(news.id, newsId))
        .limit(1);

      if (newsItems.length === 0) {
        throw new Error(`News item not found: ${newsId}`);
      }

      const newsItem = newsItems[0];
      return await this.generatePost(newsItem);
    } catch (error) {
      logger.error('Error generating blog post from news ID', error, { newsId });
      throw error;
    }
  }

  /**
   * Generate blog post from news item
   */
  async generatePost(newsItem: typeof news.$inferSelect): Promise<string> {
    try {
      logger.info('Generating blog post', { title: newsItem.title });

      const content = this.buildPostContent(newsItem);
      const filename = this.generateFilename(newsItem);
      const filepath = path.join(this.outputDir, filename);

      // Write MDX file
      await fs.writeFile(filepath, content, 'utf-8');

      // Update news item with posted timestamp
      await db
        .update(news)
        .set({ postedAt: new Date() })
        .where(eq(news.id, newsItem.id!));

      logger.info('Blog post generated successfully', {
        filepath,
        filename,
      });

      return filepath;
    } catch (error) {
      logger.error('Error generating blog post', error, { newsId: newsItem.id });
      throw error;
    }
  }

  /**
   * Generate blog posts for recent unposted news
   *
   * @param hours - Number of hours to look back (default: 24)
   * @param limit - Maximum number of posts to generate
   * @returns Array of generated file paths
   */
  async generateRecentPosts(hours: number = 24, limit: number = 10): Promise<string[]> {
    try {
      logger.info('Generating recent blog posts', { hours, limit });

      const since = new Date(Date.now() - hours * 60 * 60 * 1000);

      // Fetch unposted news from the specified time period
      const recentNews = await db
        .select()
        .from(news)
        .where(
          and(
            gte(news.publishedAt, since),
            sql`${news.postedAt} IS NULL`
          )
        )
        .orderBy(desc(news.publishedAt))
        .limit(limit);

      logger.info('Found unposted news items', { count: recentNews.length });

      const generatedFiles: string[] = [];

      for (const item of recentNews) {
        try {
          const filepath = await this.generatePost(item);
          generatedFiles.push(filepath);
        } catch (error) {
          logger.error('Failed to generate post for news item', error, {
            newsId: item.id,
            title: item.title,
          });
        }
      }

      logger.info('Blog post generation complete', {
        total: recentNews.length,
        generated: generatedFiles.length,
        failed: recentNews.length - generatedFiles.length,
      });

      return generatedFiles;
    } catch (error) {
      logger.error('Error generating recent blog posts', error);
      throw error;
    }
  }

  /**
   * Build MDX content with frontmatter
   */
  private buildPostContent(newsItem: typeof news.$inferSelect): string {
    const frontmatter = this.buildFrontmatter(newsItem);
    const body = this.buildBody(newsItem);

    return `---\n${frontmatter}\n---\n\n${body}`;
  }

  /**
   * Build frontmatter YAML
   */
  private buildFrontmatter(newsItem: typeof news.$inferSelect): string {
    const fm: BlogFrontmatter = {
      title: this.escapeYaml(newsItem.title),
      description: this.escapeYaml(
        newsItem.summary || this.generateDescription(newsItem)
      ),
      date: newsItem.publishedAt?.toISOString() || (newsItem.collectedAt?.toISOString() || new Date().toISOString()),
      category: newsItem.category || 'market',
      tags: this.generateTags(newsItem),
      relatedCoins: newsItem.relatedCoins || [],
      originalUrl: newsItem.originalUrl || '',
      source: newsItem.source,
      author: this.author,
      draft: this.defaultDraft,
    };

    const yamlLines: string[] = [];

    for (const [key, value] of Object.entries(fm)) {
      if (Array.isArray(value)) {
        if (value.length > 0) {
          yamlLines.push(`${key}: [${value.map((v) => `"${v}"`).join(', ')}]`);
        }
      } else if (value === true) {
        yamlLines.push(`${key}: true`);
      } else if (value === false) {
        yamlLines.push(`${key}: false`);
      } else if (value !== undefined && value !== null) {
        yamlLines.push(`${key}: ${value}`);
      }
    }

    return yamlLines.join('\n');
  }

  /**
   * Build post body content
   */
  private buildBody(newsItem: typeof news.$inferSelect): string {
    const lines: string[] = [];

    // Add summary
    if (newsItem.summary) {
      lines.push(newsItem.summary);
      lines.push('');
    }

    // Add original content if available
    if (newsItem.content && newsItem.content !== newsItem.summary) {
      lines.push('## 원문 내용');
      lines.push('');
      lines.push(newsItem.content);
      lines.push('');
    }

    // Add impact analysis if available
    if (newsItem.impactDirection && newsItem.impactReasoning) {
      lines.push('## 시장 영향 분석');
      lines.push('');
      lines.push(`- 방향: ${this.translateImpact(newsItem.impactDirection)}`);
      lines.push(`- 강도: ${this.translateStrength(newsItem.impactStrength)}`);
      lines.push(`- 분석: ${newsItem.impactReasoning}`);
      lines.push('');
    }

    // Add related coins if any
    if (newsItem.relatedCoins && newsItem.relatedCoins.length > 0) {
      lines.push('## 관련 코인');
      lines.push('');
      lines.push(newsItem.relatedCoins.map((coin) => `- ${coin}`).join('\n'));
      lines.push('');
    }

    // Add source link
    if (newsItem.originalUrl) {
      lines.push('## 출처');
      lines.push('');
      lines.push(`[${newsItem.source}](${newsItem.originalUrl})`);
    }

    return lines.join('\n');
  }

  /**
   * Generate filename from news item
   */
  private generateFilename(newsItem: typeof news.$inferSelect): string {
    const date = newsItem.publishedAt || newsItem.collectedAt || new Date();
    const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD

    // Create slug from title
    const slug = newsItem.title
      .toLowerCase()
      .replace(/[^\w\s가-힣-]/g, '') // Keep word characters, spaces, Korean, and hyphens
      .replace(/\s+/g, '-')
      .substring(0, 50);

    return `${dateStr}-${slug}.mdx`;
  }

  /**
   * Generate description from news content
   */
  private generateDescription(newsItem: typeof news.$inferSelect): string {
    if (newsItem.summary) {
      return newsItem.summary.split('\n')[0].substring(0, 200);
    }

    if (newsItem.content) {
      return newsItem.content.split('\n')[0].substring(0, 200);
    }

    return newsItem.title.substring(0, 200);
  }

  /**
   * Generate tags from news item
   */
  private generateTags(newsItem: typeof news.$inferSelect): string[] {
    const tags: string[] = [];

    // Add category as tag
    if (newsItem.category) {
      tags.push(newsItem.category);
    }

    // Add related coins as tags
    if (newsItem.relatedCoins && newsItem.relatedCoins.length > 0) {
      tags.push(...newsItem.relatedCoins);
    }

    // Add source as tag (without prefix)
    const sourceTag = newsItem.source
      .replace(/^(CryptoNewsAPI-|RSS-)/, '')
      .split(' ')[0];
    tags.push(sourceTag);

    return [...new Set(tags)]; // Remove duplicates
  }

  /**
   * Translate impact direction to Korean
   */
  private translateImpact(direction: string | null): string {
    const translations: Record<string, string> = {
      bullish: '강세 (Bullish)',
      bearish: '약세 (Bearish)',
      neutral: '중립 (Neutral)',
    };

    return translations[direction || ''] || direction || '알 수 없음';
  }

  /**
   * Translate impact strength to Korean
   */
  private translateStrength(strength: string | null): string {
    const translations: Record<string, string> = {
      high: '높음 (High)',
      medium: '중간 (Medium)',
      low: '낮음 (Low)',
    };

    return translations[strength || ''] || strength || '알 수 없음';
  }

  /**
   * Escape special YAML characters
   */
  private escapeYaml(text: string): string {
    return text
      .replace(/"/g, '\\"')
      .replace(/'/g, "''")
      .replace(/\n/g, ' ')
      .replace(/\r/g, '')
      .substring(0, 500);
  }

  /**
   * Generate daily summary blog post
   *
   * @param targetDate - Target date for the summary (default: today)
   * @returns File path of the generated summary
   */
  async generateDailySummary(targetDate?: Date): Promise<string> {
    try {
      const date = targetDate || new Date();
      const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD

      logger.info('Generating daily summary blog post', { date: dateStr });

      // Calculate date range (start of day to end of day)
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);

      // Fetch top news for the day
      const topNews = await db
        .select()
        .from(news)
        .where(
          and(
            gte(news.publishedAt, startDate),
            sql`${news.publishedAt} <= ${endDate}`
          )
        )
        .orderBy(desc(news.publishedAt))
        .limit(20);

      if (topNews.length === 0) {
        logger.warn('No news found for daily summary', { date: dateStr });
        throw new Error(`No news found for date: ${dateStr}`);
      }

      // Group news by category
      const categorizedNews = this.groupNewsByCategory(topNews);

      // Calculate market impact stats
      const impactStats = this.calculateImpactStats(topNews);

      // Extract all related coins
      const relatedCoins = this.extractRelatedCoins(topNews);

      // Generate AI summary intro
      const aiService = new AISummaryService();
      const aiIntro = await this.generateAISummaryIntro('daily', date, topNews, impactStats);

      // Build markdown content
      const content = this.buildSummaryMarkdown(
        'daily',
        date,
        aiIntro,
        categorizedNews,
        impactStats,
        relatedCoins
      );

      // Generate filename
      const filename = `${dateStr}-daily.md`;
      const filepath = path.join(this.outputDir, filename);

      // Write file
      await fs.writeFile(filepath, content, 'utf-8');

      logger.info('Daily summary blog post generated', {
        filepath,
        newsCount: topNews.length,
      });

      return filepath;
    } catch (error) {
      logger.error('Error generating daily summary', error);
      throw error;
    }
  }

  /**
   * Generate weekly summary blog post
   *
   * @param targetDate - Target date for the week end (default: today)
   * @returns File path of the generated summary
   */
  async generateWeeklySummary(targetDate?: Date): Promise<string> {
    try {
      const date = targetDate || new Date();

      // Calculate week start (7 days ago)
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      const startDate = new Date(date);
      startDate.setDate(startDate.getDate() - 7);
      startDate.setHours(0, 0, 0, 0);

      // Get week number for filename
      const weekNumber = this.getWeekNumber(date);
      const year = date.getFullYear();

      logger.info('Generating weekly summary blog post', {
        year,
        week: weekNumber,
      });

      // Fetch top news for the week
      const topNews = await db
        .select()
        .from(news)
        .where(
          and(
            gte(news.publishedAt, startDate),
            sql`${news.publishedAt} <= ${endDate}`
          )
        )
        .orderBy(desc(news.publishedAt))
        .limit(50);

      if (topNews.length === 0) {
        logger.warn('No news found for weekly summary', { year, week: weekNumber });
        throw new Error(`No news found for week ${weekNumber} of ${year}`);
      }

      // Group news by category
      const categorizedNews = this.groupNewsByCategory(topNews);

      // Calculate market impact stats
      const impactStats = this.calculateImpactStats(topNews);

      // Extract all related coins
      const relatedCoins = this.extractRelatedCoins(topNews);

      // Generate AI summary intro
      const aiService = new AISummaryService();
      const aiIntro = await this.generateAISummaryIntro('weekly', date, topNews, impactStats);

      // Build markdown content
      const content = this.buildSummaryMarkdown(
        'weekly',
        date,
        aiIntro,
        categorizedNews,
        impactStats,
        relatedCoins,
        startDate,
        endDate
      );

      // Generate filename
      const filename = `${year}-W${weekNumber.toString().padStart(2, '0')}-weekly.md`;
      const filepath = path.join(this.outputDir, filename);

      // Write file
      await fs.writeFile(filepath, content, 'utf-8');

      logger.info('Weekly summary blog post generated', {
        filepath,
        newsCount: topNews.length,
      });

      return filepath;
    } catch (error) {
      logger.error('Error generating weekly summary', error);
      throw error;
    }
  }

  /**
   * Generate AI summary introduction for daily/weekly posts
   */
  private async generateAISummaryIntro(
    type: 'daily' | 'weekly',
    date: Date,
    newsItems: typeof news.$inferSelect[],
    impactStats: { bullish: number; bearish: number; neutral: number }
  ): Promise<string> {
    try {
      const aiService = new AISummaryService();

      // Build context for AI
      const period = type === 'daily' ? '오늘' : '이번 주';
      const newsCount = newsItems.length;
      const topCoins = this.extractRelatedCoins(newsItems).slice(0, 5).join(', ');
      const sentiment =
        impactStats.bullish > impactStats.bearish ? '강세' :
        impactStats.bearish > impactStats.bullish ? '약세' : '중립';

      // Build prompt
      const prompt = this.buildSummaryPrompt(period, newsCount, topCoins, sentiment, newsItems.slice(0, 5));

      // Generate summary using AI
      const summary = await aiService.generateSummary(
        `${period} 비트코인 뉴스 요약`,
        prompt
      );

      return summary.summary || `${period} ${newsCount}개의 주요 뉴스를 요약합니다.`;
    } catch (error) {
      logger.warn('Failed to generate AI summary intro, using fallback', { error });
      return this.getFallbackSummaryIntro(type, newsItems.length, impactStats);
    }
  }

  /**
   * Build summary prompt for AI
   */
  private buildSummaryPrompt(
    period: string,
    newsCount: number,
    topCoins: string,
    sentiment: string,
    topStories: typeof news.$inferSelect[]
  ): string {
    const headlines = topStories.map((n, i) => `${i + 1}. ${n.title}`).join('\n');

    return `
기간: ${period}
뉴스 수: ${newsCount}개
주요 코인: ${topCoins || '없음'}
시장 심리: ${sentiment}

주요 헤드라인:
${headlines}

위 정보를 바탕으로 ${period} 비트코인 뉴스를 3-5문장으로 요약해주세요.
`;
  }

  /**
   * Get fallback summary intro when AI fails
   */
  private getFallbackSummaryIntro(
    type: 'daily' | 'weekly',
    newsCount: number,
    impactStats: { bullish: number; bearish: number; neutral: number }
  ): string {
    const period = type === 'daily' ? '오늘' : '이번 주';
    const sentiment =
      impactStats.bullish > impactStats.bearish ? '강세적인' :
      impactStats.bearish > impactStats.bullish ? '약세적인' : '중립적인';

    return `${period} ${newsCount}개의 주요 뉴스를 정리했습니다. 시장은 전반적으로 ${sentiment} 흐름을 보였습니다.`;
  }

  /**
   * Group news items by category
   */
  private groupNewsByCategory(
    newsItems: typeof news.$inferSelect[]
  ): Map<string, typeof news.$inferSelect[]> {
    const grouped = new Map<string, typeof news.$inferSelect[]>();

    for (const item of newsItems) {
      const category = item.category || 'market';
      if (!grouped.has(category)) {
        grouped.set(category, []);
      }
      grouped.get(category)!.push(item);
    }

    return grouped;
  }

  /**
   * Calculate market impact statistics
   */
  private calculateImpactStats(
    newsItems: typeof news.$inferSelect[]
  ): { bullish: number; bearish: number; neutral: number } {
    const stats = { bullish: 0, bearish: 0, neutral: 0 };

    for (const item of newsItems) {
      if (item.impactDirection) {
        stats[item.impactDirection as keyof typeof stats]++;
      } else {
        stats.neutral++;
      }
    }

    return stats;
  }

  /**
   * Extract related coins from news items
   */
  private extractRelatedCoins(
    newsItems: typeof news.$inferSelect[]
  ): string[] {
    const coinCounts = new Map<string, number>();

    for (const item of newsItems) {
      if (item.relatedCoins && Array.isArray(item.relatedCoins)) {
        for (const coin of item.relatedCoins) {
          coinCounts.set(coin, (coinCounts.get(coin) || 0) + 1);
        }
      }
    }

    // Sort by count and return coins
    return Array.from(coinCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([coin]) => coin);
  }

  /**
   * Build summary markdown content
   */
  private buildSummaryMarkdown(
    type: 'daily' | 'weekly',
    date: Date,
    aiIntro: string,
    categorizedNews: Map<string, typeof news.$inferSelect[]>,
    impactStats: { bullish: number; bearish: number; neutral: number },
    relatedCoins: string[],
    startDate?: Date,
    endDate?: Date
  ): string {
    const lines: string[] = [];

    // Title
    const typeLabel = type === 'daily' ? '일일' : '주간';
    const dateStr = date.toISOString().split('T')[0];
    lines.push(`# 비트코인 뉴스 ${typeLabel} 요약 - ${dateStr}`);
    lines.push('');

    // Date range
    if (startDate && endDate) {
      lines.push(`## 기간`);
      lines.push('');
      lines.push(`${startDate.toISOString().split('T')[0]} ~ ${endDate.toISOString().split('T')[0]}`);
      lines.push('');
    }

    // AI Summary
    lines.push(`## 요약`);
    lines.push('');
    lines.push(aiIntro);
    lines.push('');

    // Market Impact
    lines.push(`## 시장 영향 분석`);
    lines.push('');
    lines.push(`| 방향 | 개수 |`);
    lines.push(`|------|------|`);
    lines.push(`| 강세 (Bullish) | ${impactStats.bullish} |`);
    lines.push(`| 약세 (Bearish) | ${impactStats.bearish} |`);
    lines.push(`| 중립 (Neutral) | ${impactStats.neutral} |`);
    lines.push('');

    // Determine overall sentiment
    const sentiment =
      impactStats.bullish > impactStats.bearish ? '강세 (Bullish)' :
      impactStats.bearish > impactStats.bullish ? '약세 (Bearish)' : '중립 (Neutral)';
    lines.push(`**전체적인 시장 심리: ${sentiment}**`);
    lines.push('');

    // Top Stories by Category
    lines.push(`## 주요 뉴스`);
    lines.push('');

    for (const [category, items] of categorizedNews.entries()) {
      const categoryLabel = this.translateCategory(category);
      lines.push(`### ${categoryLabel}`);
      lines.push('');

      for (const item of items.slice(0, 5)) {
        lines.push(`#### ${item.title}`);
        lines.push('');

        if (item.summary) {
          lines.push(item.summary);
          lines.push('');
        }

        if (item.relatedCoins && item.relatedCoins.length > 0) {
          lines.push(`관련 코인: ${item.relatedCoins.join(', ')}`);
          lines.push('');
        }

        if (item.originalUrl) {
          lines.push(`[원문 보기](${item.originalUrl})`);
          lines.push('');
        }
      }
    }

    // Related Coins
    if (relatedCoins.length > 0) {
      lines.push(`## 관련 코인`);
      lines.push('');
      lines.push(relatedCoins.map((coin) => `- ${coin}`).join('\n'));
      lines.push('');
    }

    // Footer
    lines.push('---');
    lines.push('');
    lines.push(`*자동 생성됨: ${new Date().toISOString()}*`);
    lines.push('');
    lines.push(`*이 요약은 AI를 통해 생성되었으며, 정확성을 보장하지 않습니다.*`);

    return lines.join('\n');
  }

  /**
   * Translate category to Korean
   */
  private translateCategory(category: string): string {
    const translations: Record<string, string> = {
      market: '시장동향',
      exchange: '거래소',
      regulation: '규제',
      defi: 'DeFi',
      nft: 'NFT',
      technology: '기술',
      security: '보안',
    };

    return translations[category] || category;
  }

  /**
   * Get ISO week number from date
   */
  private getWeekNumber(date: Date): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  }

  /**
   * Delete generated MDX file
   *
   * @param filepath - Path to the MDX file
   */
  async deletePost(filepath: string): Promise<void> {
    try {
      await fs.unlink(filepath);
      logger.info('Blog post deleted', { filepath });
    } catch (error) {
      logger.error('Error deleting blog post', error, { filepath });
      throw error;
    }
  }
}
