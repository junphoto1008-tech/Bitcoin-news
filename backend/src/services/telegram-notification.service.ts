/**
 * Telegram Notification Service
 *
 * Sends automated notifications to Telegram channels/groups.
 * Supports urgent news alerts and volume surge notifications.
 */

import { Bot, GrammyError } from 'grammy';
import { createLogger } from '../lib/logger.js';
import type { NewsTable } from '../db/schema.js';

const logger = createLogger('TelegramNotification');

/**
 * Telegram notification priority
 */
export type NotificationPriority = 'urgent' | 'high' | 'normal' | 'low';

/**
 * Telegram notification configuration
 */
export interface TelegramNotificationConfig {
  botToken: string;
  defaultChatId?: string;
  enabled?: boolean;
}

/**
 * Notification message format
 */
export interface NotificationMessage {
  title: string;
  content?: string;
  url?: string;
  relatedCoins?: string[];
  priority?: NotificationPriority;
  category?: string;
}

/**
 * Volume surge notification data
 */
export interface VolumeSurgeNotification {
  coin: string;
  currentVolume: number;
  previousVolume: number;
  surgePercentage: number;
  priceChange?: number;
  timestamp: Date;
}

/**
 * Telegram Notification Service
 *
 * Manages Telegram bot for sending automated notifications.
 * Supports news alerts, volume surge alerts, and custom messages.
 */
export class TelegramNotificationService {
  private bot: Bot;
  private defaultChatId: string | undefined;
  private enabled: boolean;

  constructor(config: TelegramNotificationConfig) {
    if (!config.botToken) {
      throw new Error('Telegram bot token is required');
    }

    this.bot = new Bot(config.botToken);
    this.defaultChatId = config.defaultChatId;
    this.enabled = config.enabled !== false;

    this.setupErrorHandling();
  }

  /**
   * Setup error handling for the bot
   */
  private setupErrorHandling(): void {
    this.bot.catch((err) => {
      logger.error('Telegram bot error', err);
    });
  }

  /**
   * Send news notification to Telegram
   *
   * @param newsItem - News item to send
   * @param chatId - Target chat ID (optional, uses default if not provided)
   */
  async sendNewsNotification(
    newsItem: NewsTable,
    chatId?: string
  ): Promise<boolean> {
    if (!this.enabled) {
      logger.debug('Telegram notifications disabled, skipping');
      return false;
    }

    try {
      const targetChatId = chatId || this.defaultChatId;

      if (!targetChatId) {
        throw new Error('No chat ID provided and no default chat ID configured');
      }

      const message = this.formatNewsMessage(newsItem);

      await this.bot.api.sendMessage(targetChatId, message, {
        parse_mode: 'HTML',
      });

      logger.info('News notification sent successfully', {
        newsId: newsItem.id,
        title: newsItem.title,
        chatId: targetChatId,
      });

      return true;
    } catch (error) {
      if (error instanceof GrammyError) {
        logger.error('Telegram API error', error, {
          description: error.description,
          error_code: error.error_code,
        });
      } else {
        logger.error('Error sending news notification', error);
      }
      return false;
    }
  }

  /**
   * Send urgent news alert
   *
   * @param message - Notification message
   * @param chatId - Target chat ID (optional)
   */
  async sendUrgentAlert(
    message: NotificationMessage,
    chatId?: string
  ): Promise<boolean> {
    if (!this.enabled) {
      return false;
    }

    try {
      const targetChatId = chatId || this.defaultChatId;

      if (!targetChatId) {
        throw new Error('No chat ID provided');
      }

      const formattedMessage = this.formatUrgentMessage(message);

      // Send with high priority notification
      await this.bot.api.sendMessage(targetChatId, formattedMessage, {
        parse_mode: 'HTML',
      });

      logger.info('Urgent alert sent', {
        title: message.title,
        chatId: targetChatId,
      });

      return true;
    } catch (error) {
      logger.error('Error sending urgent alert', error);
      return false;
    }
  }

  /**
   * Send volume surge notification
   *
   * @param surge - Volume surge data
   * @param chatId - Target chat ID (optional)
   */
  async sendVolumeSurgeAlert(
    surge: VolumeSurgeNotification,
    chatId?: string
  ): Promise<boolean> {
    if (!this.enabled) {
      return false;
    }

    try {
      const targetChatId = chatId || this.defaultChatId;

      if (!targetChatId) {
        throw new Error('No chat ID provided');
      }

      const message = this.formatVolumeSurgeMessage(surge);

      await this.bot.api.sendMessage(targetChatId, message, {
        parse_mode: 'HTML',
      });

      logger.info('Volume surge alert sent', {
        coin: surge.coin,
        surgePercentage: surge.surgePercentage,
        chatId: targetChatId,
      });

      return true;
    } catch (error) {
      logger.error('Error sending volume surge alert', error);
      return false;
    }
  }

  /**
   * Send custom notification
   *
   * @param text - Message text
   * @param chatId - Target chat ID (optional)
   */
  async sendCustomNotification(text: string, chatId?: string): Promise<boolean> {
    if (!this.enabled) {
      return false;
    }

    try {
      const targetChatId = chatId || this.defaultChatId;

      if (!targetChatId) {
        throw new Error('No chat ID provided');
      }

      await this.bot.api.sendMessage(targetChatId, text);

      logger.info('Custom notification sent', {
        chatId: targetChatId,
        length: text.length,
      });

      return true;
    } catch (error) {
      logger.error('Error sending custom notification', error);
      return false;
    }
  }

  /**
   * Format news item as HTML message
   */
  private formatNewsMessage(newsItem: NewsTable): string {
    const lines: string[] = [];

    // Priority indicator
    const priority = this.determinePriority(newsItem);
    if (priority === 'urgent') {
      lines.push('🚨 <b>긴급 뉴스</b> 🚨');
    } else if (priority === 'high') {
      lines.push('⚠️ <b>중요 뉴스</b>');
    }

    // Category indicator
    const categoryEmoji = this.getCategoryEmoji(newsItem.category);
    if (categoryEmoji) {
      lines.push(`${categoryEmoji} ${this.translateCategory(newsItem.category)}`);
    }

    lines.push('');

    // Title
    lines.push(`<b>${this.escapeHtml(newsItem.title)}</b>`);

    // Summary
    if (newsItem.summary) {
      lines.push('');
      lines.push(this.escapeHtml(newsItem.summary.substring(0, 500)));
    }

    // Related coins
    if (newsItem.relatedCoins && newsItem.relatedCoins.length > 0) {
      lines.push('');
      lines.push(`<b>관련 코인:</b> ${newsItem.relatedCoins.join(', ')}`);
    }

    // Source and URL
    lines.push('');
    const sourceName = newsItem.source.replace(/^(CryptoNewsAPI-|RSS-)/, '');
    lines.push(`<i>출처: ${this.escapeHtml(sourceName)}</i>`);

    if (newsItem.originalUrl) {
      lines.push(`<a href="${newsItem.originalUrl}">원문 보기</a>`);
    }

    return lines.join('\n');
  }

  /**
   * Format urgent notification message
   */
  private formatUrgentMessage(message: NotificationMessage): string {
    const lines: string[] = ['🚨 <b>긴급 알림</b> 🚨', ''];

    // Priority indicator
    if (message.priority === 'urgent') {
      lines.push('<b>⚠️ 긴급</b>');
    }

    // Category
    if (message.category) {
      const emoji = this.getCategoryEmoji(message.category);
      if (emoji) {
        lines.push(`${emoji} ${this.translateCategory(message.category)}`);
      }
    }

    lines.push('');

    // Title
    lines.push(`<b>${this.escapeHtml(message.title)}</b>`);

    // Content
    if (message.content) {
      lines.push('');
      lines.push(this.escapeHtml(message.content.substring(0, 1000)));
    }

    // Related coins
    if (message.relatedCoins && message.relatedCoins.length > 0) {
      lines.push('');
      lines.push(`<b>관련 코인:</b> ${message.relatedCoins.join(', ')}`);
    }

    // URL
    if (message.url) {
      lines.push('');
      lines.push(`<a href="${message.url}">자세히 보기</a>`);
    }

    return lines.join('\n');
  }

  /**
   * Format volume surge message
   */
  private formatVolumeSurgeMessage(surge: VolumeSurgeNotification): string {
    const lines: string[] = [
      '📊 <b>거래량 급증 알림</b>',
      '',
      `<b>${surge.coin}</b>`,
      '',
      `거래량: ${this.formatVolume(surge.currentVolume)}`,
      `증가율: <b>+${surge.surgePercentage.toFixed(2)}%</b>`,
    ];

    if (surge.priceChange !== undefined) {
      const priceEmoji = surge.priceChange >= 0 ? '📈' : '📉';
      lines.push(
        `가격 변동: ${priceEmoji} ${surge.priceChange >= 0 ? '+' : ''}${surge.priceChange.toFixed(2)}%`
      );
    }

    lines.push('');
    lines.push(`<i>${surge.timestamp.toLocaleString('ko-KR')}</i>`);

    return lines.join('\n');
  }

  /**
   * Determine notification priority from news item
   */
  private determinePriority(newsItem: NewsTable): NotificationPriority {
    // Check impact strength
    if (newsItem.impactStrength === 'high') {
      if (newsItem.impactDirection === 'bullish' || newsItem.impactDirection === 'bearish') {
        return 'urgent';
      }
      return 'high';
    }

    // Check category
    const urgentCategories = ['regulation', 'security'];
    if (newsItem.category && urgentCategories.includes(newsItem.category)) {
      return 'high';
    }

    // Check related coins (BTC, ETH news are more important)
    const importantCoins = ['BTC', 'ETH'];
    if (
      newsItem.relatedCoins &&
      newsItem.relatedCoins.some((coin) => importantCoins.includes(coin))
    ) {
      return 'high';
    }

    return 'normal';
  }

  /**
   * Get emoji for category
   */
  private getCategoryEmoji(category: string | null): string {
    const emojis: Record<string, string> = {
      market: '📈',
      regulation: '⚖️',
      exchange: '💱',
      defi: '💰',
      nft: '🖼️',
      technology: '⚙️',
      security: '🔒',
    };

    return emojis[category || ''] || '';
  }

  /**
   * Translate category to Korean
   */
  private translateCategory(category: string | null): string {
    const translations: Record<string, string> = {
      market: '시장동향',
      regulation: '규제',
      exchange: '거래소',
      defi: 'DeFi',
      nft: 'NFT',
      technology: '기술',
      security: '보안',
    };

    return translations[category || ''] || category || '';
  }

  /**
   * Format volume number
   */
  private formatVolume(volume: number): string {
    if (volume >= 1e9) {
      return `$${(volume / 1e9).toFixed(2)}B`;
    } else if (volume >= 1e6) {
      return `$${(volume / 1e6).toFixed(2)}M`;
    } else if (volume >= 1e3) {
      return `$${(volume / 1e3).toFixed(2)}K`;
    }

    return `$${volume.toFixed(2)}`;
  }

  /**
   * Escape HTML special characters
   */
  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /**
   * Check if bot is enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Enable or disable notifications
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    logger.info('Telegram notifications', { enabled: enabled ? 'enabled' : 'disabled' });
  }

  /**
   * Get bot information
   */
  async getBotInfo(): Promise<{ id: number; name: string; username: string } | null> {
    try {
      const botInfo = await this.bot.api.getMe();
      return {
        id: botInfo.id,
        name: botInfo.first_name,
        username: botInfo.username || '',
      };
    } catch (error) {
      logger.error('Error getting bot info', error);
      return null;
    }
  }
}
