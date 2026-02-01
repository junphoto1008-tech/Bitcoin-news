/**
 * Blog Post Generator Service
 *
 * Generates MDX files with frontmatter for blog posts.
 * Automatically creates properly formatted blog content with metadata.
 */

import { createLogger } from '../lib/logger.js';
import { db } from '../db/client.js';
import { news } from '../db/schema.js';
import { eq, desc, and, gte, sql } from 'drizzle-orm';
import { promises as fs } from 'fs';
import path from 'path';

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
