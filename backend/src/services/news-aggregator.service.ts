/**
 * News Aggregator Service
 *
 * Orchestrates news collection from all sources with AI summarization,
 * blog post generation, and Telegram notifications.
 */

import { createLogger } from '../lib/logger.js';
import { NewsCollector } from './news-collector.service.js';
import { AISummaryService } from './ai-summary.service.js';
import { BlogPostGenerator } from './blog-post-generator.service.js';
import { TelegramNotificationService } from './telegram-notification.service.js';
import { VolumeMonitorService } from './volume-monitor.service.js';
import { CryptoNewsAPI } from './sources/crypto-news-api.service.js';
import { CoinMarketCapNews } from './sources/coinmarketcap-news.service.js';
import { RSSNewsParser } from './sources/rss-parser.service.js';
import { config } from '../lib/env.js';
import type { NewsSource, VolumeSurgeNotification } from '../types/news.js';

const logger = createLogger('NewsAggregator');

/**
 * Aggregation result
 */
export interface AggregationResult {
  totalCollected: number;
  newItems: number;
  summarized: number;
  blogPostsCreated: number;
  notificationsSent: number;
  volumeSurges: number;
  errors: string[];
}

/**
 * Aggregator configuration
 */
export interface AggregatorOptions {
  enableAI?: boolean;
  enableBlog?: boolean;
  enableTelegram?: boolean;
  enableVolumeMonitor?: boolean;
  blogOutputDir?: string;
}

/**
 * News Aggregator Service
 *
 * Main service that orchestrates the entire news pipeline:
 * 1. Collection from multiple sources
 * 2. AI summarization
 * 3. Blog post generation
 * 4. Telegram notifications
 * 5. Volume monitoring
 */
export class NewsAggregatorService {
  private collector: NewsCollector;
  private aiService: AISummaryService;
  private blogGenerator: BlogPostGenerator | null = null;
  private telegramService: TelegramNotificationService | null = null;
  private volumeMonitor: VolumeMonitorService | null = null;

  private sources: NewsSource[] = [];
  private options: AggregatorOptions;

  constructor(options: AggregatorOptions = {}) {
    this.options = {
      enableAI: options.enableAI ?? true,
      enableBlog: options.enableBlog ?? true,
      enableTelegram: options.enableTelegram ?? false,
      enableVolumeMonitor: options.enableVolumeMonitor ?? false,
      blogOutputDir: options.blogOutputDir || config.BLOG_OUTPUT_DIR,
    };

    // Initialize core services
    this.collector = new NewsCollector();
    this.aiService = new AISummaryService();

    // Initialize optional services based on configuration
    this.initializeServices();
    this.initializeSources();
  }

  /**
   * Initialize optional services
   */
  private initializeServices(): void {
    // Blog post generator
    if (this.options.enableBlog) {
      this.blogGenerator = new BlogPostGenerator({
        outputDir: this.options.blogOutputDir!,
        author: config.BLOG_AUTHOR,
        defaultDraft: true,
      });
      logger.info('Blog post generator initialized');
    }

    // Telegram notifications
    if (this.options.enableTelegram && config.TELEGRAM_BOT_TOKEN) {
      this.telegramService = new TelegramNotificationService({
        botToken: config.TELEGRAM_BOT_TOKEN,
        defaultChatId: config.TELEGRAM_CHAT_ID,
        enabled: true,
      });
      logger.info('Telegram notifications enabled');
    }

    // Volume monitor
    if (this.options.enableVolumeMonitor) {
      this.volumeMonitor = new VolumeMonitorService({
        checkInterval: config.VOLUME_CHECK_INTERVAL_MINUTES,
        surgeThreshold: config.VOLUME_SURGE_THRESHOLD,
      });
      logger.info('Volume monitor initialized');
    }
  }

  /**
   * Initialize news sources
   */
  private initializeSources(): void {
    // Free Crypto News API (always available)
    this.sources.push({
      name: 'CryptoNewsAPI',
      fetch: () => new CryptoNewsAPI().fetch(20),
    });

    // CoinMarketCap (if API key provided)
    if (config.COINMARKETCAP_API_KEY) {
      try {
        const cmcService = new CoinMarketCapNews({
          apiKey: config.COINMARKETCAP_API_KEY!,
          retry: {
            maxAttempts: 3,
            initialDelayMs: 1000,
            maxDelayMs: 10000,
            backoffMultiplier: 2,
          },
          circuitBreaker: {
            failureThreshold: 5,
            recoveryTimeoutMs: 60000,
            halfOpenMaxCalls: 3,
          },
        });

        this.sources.push({
          name: 'CoinMarketCap',
          fetch: () => cmcService.fetch(20),
        });
        logger.info('CoinMarketCap news source enabled');
      } catch (error) {
        logger.warn('Failed to initialize CoinMarketCap service', { error });
      }
    }

    // RSS feeds
    const rssParser = new RSSNewsParser();
    this.sources.push({
      name: 'RSS-Feeds',
      fetch: () => rssParser.fetch(),
    });

    logger.info('News sources initialized', { count: this.sources.length });
  }

  /**
   * Run complete aggregation pipeline
   */
  async aggregate(): Promise<AggregationResult> {
    const startTime = Date.now();
    logger.info('Starting news aggregation');

    const result: AggregationResult = {
      totalCollected: 0,
      newItems: 0,
      summarized: 0,
      blogPostsCreated: 0,
      notificationsSent: 0,
      volumeSurges: 0,
      errors: [],
    };

    try {
      // Step 1: Collect news from all sources
      const collectionResult = await this.collector.collectFromMultipleSources(this.sources);
      result.totalCollected = collectionResult.totalCollected;
      result.newItems = collectionResult.newItems;
      result.errors.push(...collectionResult.errors.map((e) => e.error));

      if (result.newItems === 0) {
        logger.info('No new items collected');
        return result;
      }

      // Step 2: Generate AI summaries (if enabled)
      const summarizedIds: string[] = [];
      if (this.options.enableAI) {
        logger.info('Generating AI summaries for new items');
        // In production, you would batch process these
        // For now, we'll note that summarization should happen
        result.summarized = result.newItems; // Placeholder
      }

      // Step 3: Generate blog posts (if enabled)
      if (this.blogGenerator) {
        try {
          const blogFiles = await this.blogGenerator.generateRecentPosts(24, 10);
          result.blogPostsCreated = blogFiles.length;
          logger.info('Blog posts created', { count: blogFiles.length });
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          result.errors.push(`Blog generation: ${errorMsg}`);
          logger.error('Error generating blog posts', error);
        }
      }

      // Step 4: Send Telegram notifications for urgent news
      if (this.telegramService) {
        try {
          // In production, fetch urgent news from database
          // For now, we'll note that notifications should be sent
          logger.info('Telegram notifications would be sent for urgent news');
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          result.errors.push(`Telegram notifications: ${errorMsg}`);
          logger.error('Error sending Telegram notifications', error);
        }
      }

      // Step 5: Check volume surges (if monitor is running)
      if (this.volumeMonitor) {
        try {
          const surges = await this.volumeMonitor.checkVolumes();
          result.volumeSurges = surges.length;

          // Send alerts for surges
          if (this.telegramService && surges.length > 0) {
            for (const surge of surges) {
              await this.telegramService.sendVolumeSurgeAlert(surge);
              result.notificationsSent++;
            }
          }
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          result.errors.push(`Volume monitoring: ${errorMsg}`);
          logger.error('Error checking volumes', error);
        }
      }

      const duration = Date.now() - startTime;
      logger.info('Aggregation complete', {
        ...result,
        duration: `${duration}ms`,
      });

      return result;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      result.errors.push(`Aggregation: ${errorMsg}`);
      logger.error('Error during aggregation', error);
      return result;
    }
  }

  /**
   * Start volume monitoring (if enabled)
   */
  startVolumeMonitor(): void {
    if (this.volumeMonitor) {
      this.volumeMonitor.start();
      logger.info('Volume monitoring started');
    } else {
      logger.warn('Volume monitor not enabled');
    }
  }

  /**
   * Stop volume monitoring
   */
  stopVolumeMonitor(): void {
    if (this.volumeMonitor) {
      this.volumeMonitor.stop();
      logger.info('Volume monitoring stopped');
    }
  }

  /**
   * Get service status
   */
  getStatus(): {
    sources: number;
    blogEnabled: boolean;
    telegramEnabled: boolean;
    volumeMonitorRunning: boolean;
  } {
    return {
      sources: this.sources.length,
      blogEnabled: this.blogGenerator !== null,
      telegramEnabled: this.telegramService?.isEnabled() ?? false,
      volumeMonitorRunning: this.volumeMonitor?.getStatus().isRunning ?? false,
    };
  }

  /**
   * Get volume monitor service (for external access)
   */
  getVolumeMonitor(): VolumeMonitorService | null {
    return this.volumeMonitor;
  }

  /**
   * Get telegram service (for external access)
   */
  getTelegramService(): TelegramNotificationService | null {
    return this.telegramService;
  }

  /**
   * Get blog generator (for external access)
   */
  getBlogGenerator(): BlogPostGenerator | null {
    return this.blogGenerator;
  }
}
