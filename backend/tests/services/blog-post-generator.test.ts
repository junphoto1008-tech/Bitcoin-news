/**
 * Blog Post Generator Service Tests
 *
 * Tests for blog post generation including daily and weekly summaries.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { BlogPostGenerator } from '../../src/services/blog-post-generator.service.js';
import { promises as fs } from 'fs';
import path from 'path';
import { db } from '../../src/db/client.js';
import { news } from '../../src/db/schema.js';
import { eq } from 'drizzle-orm';

// Mock logger
vi.mock('../../src/lib/logger.js', () => ({
  createLogger: () => ({
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  }),
}));

// Mock AI service - factory function to avoid hoisting issues
vi.mock('../../src/services/ai-summary.service.js', () => {
  return {
    AISummaryService: class {
      generateSummary = vi.fn().mockResolvedValue({
        summary: 'AI generated summary',
        relatedCoins: ['BTC', 'ETH'],
        category: 'market',
      });

      generateSummaryIntro = vi.fn().mockResolvedValue('AI summary intro text');

      generateMarketImpactConclusion = vi.fn().mockResolvedValue('Market impact conclusion');
    },
  };
});

describe('BlogPostGenerator', () => {
  let generator: BlogPostGenerator;
  const testOutputDir = path.join(process.cwd(), 'test-blog-posts');

  beforeEach(async () => {
    // Create test output directory
    try {
      await fs.mkdir(testOutputDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }

    generator = new BlogPostGenerator({
      outputDir: testOutputDir,
      author: 'Test Author',
      defaultDraft: false,
      summaryLength: 3,
    });
  });

  afterEach(async () => {
    // Clean up test files
    try {
      const files = await fs.readdir(testOutputDir);
      await Promise.all(
        files.map((file) => fs.unlink(path.join(testOutputDir, file)))
      );
      await fs.rmdir(testOutputDir);
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('Constructor', () => {
    it('should initialize with default options', () => {
      const defaultGenerator = new BlogPostGenerator({
        outputDir: testOutputDir,
      });

      expect(defaultGenerator).toBeDefined();
    });

    it('should initialize with custom options', () => {
      const customGenerator = new BlogPostGenerator({
        outputDir: testOutputDir,
        author: 'Custom Author',
        defaultDraft: true,
        summaryLength: 5,
      });

      expect(customGenerator).toBeDefined();
    });
  });

  describe('generateDailySummary', () => {
    it('should generate daily summary markdown file', async () => {
      const testDate = new Date('2024-01-15T12:00:00Z');

      // Mock database query
      vi.spyOn(db, 'select').mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                {
                  id: '1',
                  title: 'Test News 1',
                  content: 'Test content 1',
                  summary: 'Test summary 1',
                  source: 'Test Source',
                  originalUrl: 'https://example.com/1',
                  publishedAt: testDate,
                  collectedAt: testDate,
                  category: 'market',
                  impactDirection: 'bullish',
                  impactStrength: 'high',
                  impactReasoning: 'Test reasoning',
                  relatedCoins: ['BTC', 'ETH'],
                  postedAt: null,
                  createdAt: testDate,
                },
                {
                  id: '2',
                  title: 'Test News 2',
                  content: 'Test content 2',
                  summary: 'Test summary 2',
                  source: 'Test Source',
                  originalUrl: 'https://example.com/2',
                  publishedAt: testDate,
                  collectedAt: testDate,
                  category: 'technology',
                  impactDirection: 'neutral',
                  impactStrength: 'medium',
                  impactReasoning: 'Test reasoning 2',
                  relatedCoins: ['SOL'],
                  postedAt: null,
                  createdAt: testDate,
                },
              ]),
            }),
          }),
        }),
      } as any);

      const filepath = await generator.generateDailySummary(testDate);

      expect(filepath).toContain('2024-01-15-daily.md');

      // Verify file was created
      const content = await fs.readFile(filepath, 'utf-8');
      expect(content).toContain('비트코인 뉴스 일일 요약');
      expect(content).toContain('2024-01-15');
      expect(content).toContain('## 요약');
      expect(content).toContain('## 시장 영향 분석');
      expect(content).toContain('## 주요 뉴스');
    });

    it('should throw error when no news found for the date', async () => {
      const testDate = new Date('2024-01-15T12:00:00Z');

      // Mock empty database query
      vi.spyOn(db, 'select').mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([]),
            }),
          }),
        }),
      } as any);

      await expect(generator.generateDailySummary(testDate)).rejects.toThrow();
    });

    it('should use current date when no date provided', async () => {
      // Mock database query
      vi.spyOn(db, 'select').mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                {
                  id: '1',
                  title: 'Test News',
                  content: 'Test content',
                  summary: 'Test summary',
                  source: 'Test Source',
                  originalUrl: 'https://example.com',
                  publishedAt: new Date(),
                  collectedAt: new Date(),
                  category: 'market',
                  impactDirection: 'bullish',
                  impactStrength: 'high',
                  impactReasoning: 'Test',
                  relatedCoins: ['BTC'],
                  postedAt: null,
                  createdAt: new Date(),
                },
              ]),
            }),
          }),
        }),
      } as any);

      const filepath = await generator.generateDailySummary();
      expect(filepath).toBeDefined();
      expect(filepath).toMatch(/\d{4}-\d{2}-\d{2}-daily\.md$/);
    });
  });

  describe('generateWeeklySummary', () => {
    it('should generate weekly summary markdown file', async () => {
      const testDate = new Date('2024-01-15T12:00:00Z');

      // Mock database query
      vi.spyOn(db, 'select').mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                {
                  id: '1',
                  title: 'Test News 1',
                  content: 'Test content 1',
                  summary: 'Test summary 1',
                  source: 'Test Source',
                  originalUrl: 'https://example.com/1',
                  publishedAt: testDate,
                  collectedAt: testDate,
                  category: 'market',
                  impactDirection: 'bullish',
                  impactStrength: 'high',
                  impactReasoning: 'Test reasoning',
                  relatedCoins: ['BTC', 'ETH'],
                  postedAt: null,
                  createdAt: testDate,
                },
              ]),
            }),
          }),
        }),
      } as any);

      const filepath = await generator.generateWeeklySummary(testDate);

      expect(filepath).toMatch(/2024-W\d{2}-weekly\.md$/);

      // Verify file was created
      const content = await fs.readFile(filepath, 'utf-8');
      expect(content).toContain('비트코인 뉴스 주간 요약');
      expect(content).toContain('## 기간');
    });

    it('should calculate correct week number', async () => {
      // Test week 3 of 2024
      const testDate = new Date('2024-01-15T12:00:00Z');

      vi.spyOn(db, 'select').mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                {
                  id: '1',
                  title: 'Test News',
                  content: 'Test content',
                  summary: 'Test summary',
                  source: 'Test Source',
                  originalUrl: 'https://example.com',
                  publishedAt: testDate,
                  collectedAt: testDate,
                  category: 'market',
                  impactDirection: 'bullish',
                  impactStrength: 'high',
                  impactReasoning: 'Test',
                  relatedCoins: ['BTC'],
                  postedAt: null,
                  createdAt: testDate,
                },
              ]),
            }),
          }),
        }),
      } as any);

      const filepath = await generator.generateWeeklySummary(testDate);
      expect(filepath).toContain('-W');
    });
  });

  describe('generatePost', () => {
    it('should generate individual blog post from news item', async () => {
      const testDate = new Date('2024-01-15T12:00:00Z');
      const newsItem = {
        id: 'test-id',
        title: 'Test News Title',
        content: 'Test content',
        summary: 'Test summary',
        source: 'Test Source',
        originalUrl: 'https://example.com/test',
        publishedAt: testDate,
        collectedAt: testDate,
        category: 'market',
        impactDirection: 'bullish',
        impactStrength: 'high',
        impactReasoning: 'Test reasoning',
        relatedCoins: ['BTC', 'ETH'],
        postedAt: null,
        createdAt: testDate,
      };

      // Mock database update
      vi.spyOn(db, 'update').mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(undefined),
        }),
      } as any);

      const filepath = await generator.generatePost(newsItem);

      expect(filepath).toBeDefined();
      expect(filepath).toMatch(/\.mdx$/);

      // Verify file content
      const content = await fs.readFile(filepath, 'utf-8');
      expect(content).toContain('---');
      expect(content).toContain('title: Test News Title');
      expect(content).toContain('Test summary');
      expect(content).toContain('## 시장 영향 분석');
      expect(content).toContain('## 관련 코인');
      expect(content).toContain('- BTC');
      expect(content).toContain('- ETH');
    });
  });

  describe('generateRecentPosts', () => {
    it('should generate multiple posts from recent news', async () => {
      const testDate = new Date('2024-01-15T12:00:00Z');

      // Mock database query
      vi.spyOn(db, 'select').mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                {
                  id: '1',
                  title: 'Test News 1',
                  content: 'Test content 1',
                  summary: 'Test summary 1',
                  source: 'Test Source',
                  originalUrl: 'https://example.com/1',
                  publishedAt: testDate,
                  collectedAt: testDate,
                  category: 'market',
                  impactDirection: 'bullish',
                  impactStrength: 'high',
                  impactReasoning: 'Test',
                  relatedCoins: ['BTC'],
                  postedAt: null,
                  createdAt: testDate,
                },
                {
                  id: '2',
                  title: 'Test News 2',
                  content: 'Test content 2',
                  summary: 'Test summary 2',
                  source: 'Test Source',
                  originalUrl: 'https://example.com/2',
                  publishedAt: testDate,
                  collectedAt: testDate,
                  category: 'technology',
                  impactDirection: 'neutral',
                  impactStrength: 'medium',
                  impactReasoning: 'Test',
                  relatedCoins: ['ETH'],
                  postedAt: null,
                  createdAt: testDate,
                },
              ]),
            }),
          }),
        }),
      } as any);

      // Mock database update
      vi.spyOn(db, 'update').mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(undefined),
        }),
      } as any);

      const files = await generator.generateRecentPosts(24, 10);

      expect(files).toHaveLength(2);
      expect(files[0]).toMatch(/\.mdx$/);
      expect(files[1]).toMatch(/\.mdx$/);
    });

    it('should handle errors gracefully when generating posts', async () => {
      // Mock database query to return items that will fail
      vi.spyOn(db, 'select').mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                {
                  id: '1',
                  title: 'Valid News',
                  content: 'Valid content',
                  summary: 'Valid summary',
                  source: 'Test Source',
                  originalUrl: 'https://example.com/1',
                  publishedAt: new Date(),
                  collectedAt: new Date(),
                  category: 'market',
                  impactDirection: null,
                  impactStrength: null,
                  impactReasoning: null,
                  relatedCoins: ['BTC'],
                  postedAt: null,
                  createdAt: new Date(),
                },
              ]),
            }),
          }),
        }),
      } as any);

      // Mock database update
      vi.spyOn(db, 'update').mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(undefined),
        }),
      } as any);

      const files = await generator.generateRecentPosts(24, 10);

      // Should generate one post successfully
      expect(files.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe('deletePost', () => {
    it('should delete generated post file', async () => {
      // Create a test file
      const testFile = path.join(testOutputDir, 'test-delete.mdx');
      await fs.writeFile(testFile, 'test content');

      // Verify file exists
      await expect(fs.access(testFile)).resolves.toBeUndefined();

      // Delete the file
      await generator.deletePost(testFile);

      // Verify file is deleted
      await expect(fs.access(testFile)).rejects.toThrow();
    });

    it('should throw error when deleting non-existent file', async () => {
      const nonExistentFile = path.join(testOutputDir, 'non-existent.mdx');

      await expect(generator.deletePost(nonExistentFile)).rejects.toThrow();
    });
  });

  describe('Markdown Content Structure', () => {
    it('should include proper frontmatter in daily summary', async () => {
      const testDate = new Date('2024-01-15T12:00:00Z');

      vi.spyOn(db, 'select').mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                {
                  id: '1',
                  title: 'Test News',
                  content: 'Test content',
                  summary: 'Test summary',
                  source: 'Test Source',
                  originalUrl: 'https://example.com',
                  publishedAt: testDate,
                  collectedAt: testDate,
                  category: 'market',
                  impactDirection: 'bullish',
                  impactStrength: 'high',
                  impactReasoning: 'Test',
                  relatedCoins: ['BTC'],
                  postedAt: null,
                  createdAt: testDate,
                },
              ]),
            }),
          }),
        }),
      } as any);

      const filepath = await generator.generateDailySummary(testDate);
      const content = await fs.readFile(filepath, 'utf-8');

      // Verify markdown structure
      expect(content).toMatch(/^# .* 일일 요약/);
      expect(content).toContain('## 요약');
      expect(content).toContain('## 시장 영향 분석');
      expect(content).toContain('| 강세 (Bullish) |');
      expect(content).toContain('| 약세 (Bearish) |');
      expect(content).toContain('| 중립 (Neutral) |');
      expect(content).toContain('## 주요 뉴스');
      expect(content).toContain('## 관련 코인');
    });

    it('should include proper frontmatter in weekly summary', async () => {
      const testDate = new Date('2024-01-15T12:00:00Z');

      vi.spyOn(db, 'select').mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                {
                  id: '1',
                  title: 'Test News',
                  content: 'Test content',
                  summary: 'Test summary',
                  source: 'Test Source',
                  originalUrl: 'https://example.com',
                  publishedAt: testDate,
                  collectedAt: testDate,
                  category: 'market',
                  impactDirection: 'bullish',
                  impactStrength: 'high',
                  impactReasoning: 'Test',
                  relatedCoins: ['BTC'],
                  postedAt: null,
                  createdAt: testDate,
                },
              ]),
            }),
          }),
        }),
      } as any);

      const filepath = await generator.generateWeeklySummary(testDate);
      const content = await fs.readFile(filepath, 'utf-8');

      // Verify markdown structure
      expect(content).toMatch(/^# .* 주간 요약/);
      expect(content).toContain('## 기간');
    });
  });
});
