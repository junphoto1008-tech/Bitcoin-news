/**
 * Test Suite: TelegramNotificationService
 *
 * Tests the Telegram notification functionality including:
 * - News notifications
 * - Urgent alerts
 * - Volume surge alerts
 * - Custom notifications
 * - Error handling and retries
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  TelegramNotificationService,
  NotificationPriority,
  type TelegramNotificationConfig,
  type NotificationMessage,
  type VolumeSurgeNotification,
} from '../../src/services/telegram-notification.service.js';
import type { NewsTable } from '../../src/db/schema.js';

// Mock Grammy (Telegram bot library)
vi.mock('grammy', () => ({
  Bot: vi.fn().mockImplementation(() => ({
    api: {
      sendMessage: vi.fn(),
      getMe: vi.fn(),
    },
    catch: vi.fn(),
  })),
  GrammyError: class extends Error {
    description: string;
    error_code: number;
    constructor(message: string, description: string, errorCode: number) {
      super(message);
      this.description = description;
      this.error_code = errorCode;
    }
  },
}));

describe('TelegramNotificationService', () => {
  let service: TelegramNotificationService;
  let mockBot: any;
  const testConfig: TelegramNotificationConfig = {
    botToken: 'test-bot-token',
    defaultChatId: 'test-chat-id',
    enabled: true,
  };

  beforeEach(() => {
    // Import mocked Grammy
    const { Bot } = require('grammy');
    mockBot = new Bot(testConfig.botToken);

    // Mock sendMessage to resolve successfully
    mockBot.api.sendMessage.mockResolvedValue({ message_id: 123 });

    // Mock getMe
    mockBot.api.getMe.mockResolvedValue({
      id: 123456789,
      first_name: 'Test Bot',
      username: 'test_bot',
    });

    service = new TelegramNotificationService(testConfig);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with bot token', () => {
      // Act & Assert
      expect(service).toBeDefined();
      expect(service.isEnabled()).toBe(true);
    });

    it('should throw error when bot token is missing', () => {
      // Act & Assert
      expect(() => new TelegramNotificationService({ botToken: '' }))
        .toThrow('Telegram bot token is required');
    });

    it('should be enabled by default', () => {
      // Arrange & Act
      const enabledService = new TelegramNotificationService({
        botToken: 'test-token',
      });

      // Assert
      expect(enabledService.isEnabled()).toBe(true);
    });

    it('should respect enabled flag', () => {
      // Arrange & Act
      const disabledService = new TelegramNotificationService({
        botToken: 'test-token',
        enabled: false,
      });

      // Assert
      expect(disabledService.isEnabled()).toBe(false);
    });
  });

  describe('sendNewsNotification', () => {
    it('should send news notification successfully', async () => {
      // Arrange
      const newsItem: NewsTable = {
        id: '123',
        title: 'Bitcoin Reaches New All-Time High',
        content: 'Bitcoin has reached a new all-time high...',
        summary: '비트코인이 새로운 최고가를 기록했습니다.',
        source: 'CryptoNewsAPI',
        originalUrl: 'https://example.com/btc-news',
        publishedAt: new Date(),
        collectedAt: new Date(),
        createdAt: new Date(),
        category: 'market',
        relatedCoins: ['BTC', 'ETH'],
        impactDirection: 'bullish',
        impactStrength: 'high',
        impactReasoning: 'Strong institutional buying',
        postedAt: null,
      };

      // Act
      const result = await service.sendNewsNotification(newsItem);

      // Assert
      expect(result).toBe(true);
      expect(mockBot.api.sendMessage).toHaveBeenCalledWith(
        'test-chat-id',
        expect.stringContaining('Bitcoin'),
        { parse_mode: 'HTML' }
      );
    });

    it('should use provided chatId', async () => {
      // Arrange
      const newsItem: NewsTable = {
        id: '123',
        title: 'Test News',
        content: 'Content',
        summary: null,
        source: 'Test',
        originalUrl: null,
        publishedAt: null,
        collectedAt: new Date(),
        createdAt: new Date(),
        category: null,
        relatedCoins: [],
        postedAt: null,
      };

      // Act
      await service.sendNewsNotification(newsItem, 'custom-chat-id');

      // Assert
      expect(mockBot.api.sendMessage).toHaveBeenCalledWith(
        'custom-chat-id',
        expect.any(String),
        { parse_mode: 'HTML' }
      );
    });

    it('should return false when service is disabled', async () => {
      // Arrange
      const disabledService = new TelegramNotificationService({
        botToken: 'test-token',
        enabled: false,
      });

      const newsItem: NewsTable = {
        id: '123',
        title: 'Test News',
        content: 'Content',
        summary: null,
        source: 'Test',
        originalUrl: null,
        publishedAt: null,
        collectedAt: new Date(),
        createdAt: new Date(),
        category: null,
        relatedCoins: [],
        postedAt: null,
      };

      // Act
      const result = await disabledService.sendNewsNotification(newsItem);

      // Assert
      expect(result).toBe(false);
      expect(mockBot.api.sendMessage).not.toHaveBeenCalled();
    });

    it('should handle API errors gracefully', async () => {
      // Arrange
      mockBot.api.sendMessage.mockRejectedValue(new Error('API Error'));

      const newsItem: NewsTable = {
        id: '123',
        title: 'Test News',
        content: 'Content',
        summary: null,
        source: 'Test',
        originalUrl: null,
        publishedAt: null,
        collectedAt: new Date(),
        createdAt: new Date(),
        category: null,
        relatedCoins: [],
        postedAt: null,
      };

      // Act
      const result = await service.sendNewsNotification(newsItem);

      // Assert
      expect(result).toBe(false);
    });

    it('should handle GrammyError specifically', async () => {
      // Arrange
      const { GrammyError } = require('grammy');
      const grammyError = new GrammyError('Chat not found', 'Bad Request: chat not found', 400);
      mockBot.api.sendMessage.mockRejectedValue(grammyError);

      const newsItem: NewsTable = {
        id: '123',
        title: 'Test News',
        content: 'Content',
        summary: null,
        source: 'Test',
        originalUrl: null,
        publishedAt: null,
        collectedAt: new Date(),
        createdAt: new Date(),
        category: null,
        relatedCoins: [],
        postedAt: null,
      };

      // Act
      const result = await service.sendNewsNotification(newsItem);

      // Assert
      expect(result).toBe(false);
    });

    it('should escape HTML special characters in title', async () => {
      // Arrange
      const newsItem: NewsTable = {
        id: '123',
        title: '<script>alert("XSS")</script> & "quotes"',
        content: 'Content',
        summary: null,
        source: 'Test',
        originalUrl: null,
        publishedAt: null,
        collectedAt: new Date(),
        createdAt: new Date(),
        category: null,
        relatedCoins: [],
        postedAt: null,
      };

      // Act
      await service.sendNewsNotification(newsItem);

      // Assert
      const sentMessage = mockBot.api.sendMessage.mock.calls[0][1];
      expect(sentMessage).not.toContain('<script>');
      expect(sentMessage).toContain('&lt;script&gt;');
    });
  });

  describe('sendUrgentAlert', () => {
    it('should send urgent alert successfully', async () => {
      // Arrange
      const message: NotificationMessage = {
        title: 'URGENT: Bitcoin ETF Approved',
        content: 'SEC has approved Bitcoin spot ETF',
        priority: 'urgent',
        category: 'regulation',
        relatedCoins: ['BTC'],
        url: 'https://example.com/news',
      };

      // Act
      const result = await service.sendUrgentAlert(message);

      // Assert
      expect(result).toBe(true);
      expect(mockBot.api.sendMessage).toHaveBeenCalledWith(
        'test-chat-id',
        expect.stringContaining('긴급'),
        { parse_mode: 'HTML' }
      );
    });

    it('should include priority indicator', async () => {
      // Arrange
      const message: NotificationMessage = {
        title: 'Important News',
        priority: 'urgent',
      };

      // Act
      await service.sendUrgentAlert(message);

      // Assert
      const sentMessage = mockBot.api.sendMessage.mock.calls[0][1];
      expect(sentMessage).toContain('🚨');
    });
  });

  describe('sendVolumeSurgeAlert', () => {
    it('should send volume surge notification', async () => {
      // Arrange
      const surge: VolumeSurgeNotification = {
        coin: 'BTC',
        currentVolume: 5000000000,
        previousVolume: 1000000000,
        surgePercentage: 400,
        priceChange: 5.5,
        timestamp: new Date(),
      };

      // Act
      const result = await service.sendVolumeSurgeAlert(surge);

      // Assert
      expect(result).toBe(true);
      expect(mockBot.api.sendMessage).toHaveBeenCalled();
    });

    it('should format volume correctly in billions', async () => {
      // Arrange
      const surge: VolumeSurgeNotification = {
        coin: 'BTC',
        currentVolume: 5_000_000_000,
        previousVolume: 1_000_000_000,
        surgePercentage: 400,
        timestamp: new Date(),
      };

      // Act
      await service.sendVolumeSurgeAlert(surge);

      // Assert
      const sentMessage = mockBot.api.sendMessage.mock.calls[0][1];
      expect(sentMessage).toContain('$5.00B');
    });

    it('should format volume correctly in millions', async () => {
      // Arrange
      const surge: VolumeSurgeNotification = {
        coin: 'ETH',
        currentVolume: 500_000_000,
        previousVolume: 100_000_000,
        surgePercentage: 400,
        timestamp: new Date(),
      };

      // Act
      await service.sendVolumeSurgeAlert(surge);

      // Assert
      const sentMessage = mockBot.api.sendMessage.mock.calls[0][1];
      expect(sentMessage).toContain('$500.00M');
    });

    it('should format volume correctly in thousands', async () => {
      // Arrange
      const surge: VolumeSurgeNotification = {
        coin: 'SOL',
        currentVolume: 5_000,
        previousVolume: 1_000,
        surgePercentage: 400,
        timestamp: new Date(),
      };

      // Act
      await service.sendVolumeSurgeAlert(surge);

      // Assert
      const sentMessage = mockBot.api.sendMessage.mock.calls[0][1];
      expect(sentMessage).toContain('$5000.00');
    });

    it('should include price change when provided', async () => {
      // Arrange
      const surge: VolumeSurgeNotification = {
        coin: 'BTC',
        currentVolume: 5_000_000_000,
        previousVolume: 1_000_000_000,
        surgePercentage: 400,
        priceChange: 7.5,
        timestamp: new Date(),
      };

      // Act
      await service.sendVolumeSurgeAlert(surge);

      // Assert
      const sentMessage = mockBot.api.sendMessage.mock.calls[0][1];
      expect(sentMessage).toContain('+7.50%');
      expect(sentMessage).toContain('📈');
    });

    it('should show negative price change with down emoji', async () => {
      // Arrange
      const surge: VolumeSurgeNotification = {
        coin: 'BTC',
        currentVolume: 5_000_000_000,
        previousVolume: 1_000_000_000,
        surgePercentage: 400,
        priceChange: -3.5,
        timestamp: new Date(),
      };

      // Act
      await service.sendVolumeSurgeAlert(surge);

      // Assert
      const sentMessage = mockBot.api.sendMessage.mock.calls[0][1];
      expect(sentMessage).toContain('-3.50%');
      expect(sentMessage).toContain('📉');
    });
  });

  describe('sendCustomNotification', () => {
    it('should send custom message', async () => {
      // Arrange
      const text = 'Custom notification message';

      // Act
      const result = await service.sendCustomNotification(text);

      // Assert
      expect(result).toBe(true);
      expect(mockBot.api.sendMessage).toHaveBeenCalledWith(
        'test-chat-id',
        text
      );
    });

    it('should not use parse_mode for custom messages', async () => {
      // Arrange
      const text = 'Plain text message';

      // Act
      await service.sendCustomNotification(text);

      // Assert
      expect(mockBot.api.sendMessage).toHaveBeenCalledWith(
        'test-chat-id',
        text
      );
      // parse_mode should not be in the call
    });
  });

  describe('setEnabled', () => {
    it('should enable notifications', () => {
      // Arrange
      service.setEnabled(false);

      // Act
      service.setEnabled(true);

      // Assert
      expect(service.isEnabled()).toBe(true);
    });

    it('should disable notifications', () => {
      // Arrange
      service.setEnabled(true);

      // Act
      service.setEnabled(false);

      // Assert
      expect(service.isEnabled()).toBe(false);
    });
  });

  describe('getBotInfo', () => {
    it('should return bot information', async () => {
      // Act
      const botInfo = await service.getBotInfo();

      // Assert
      expect(botInfo).toEqual({
        id: 123456789,
        name: 'Test Bot',
        username: 'test_bot',
      });
    });

    it('should handle API errors', async () => {
      // Arrange
      mockBot.api.getMe.mockRejectedValue(new Error('API Error'));

      // Act
      const botInfo = await service.getBotInfo();

      // Assert
      expect(botInfo).toBeNull();
    });

    it('should handle missing username', async () => {
      // Arrange
      mockBot.api.getMe.mockResolvedValue({
        id: 123456789,
        first_name: 'Test Bot',
        username: undefined,
      });

      // Act
      const botInfo = await service.getBotInfo();

      // Assert
      expect(botInfo).toEqual({
        id: 123456789,
        name: 'Test Bot',
        username: '',
      });
    });
  });

  describe('message formatting', () => {
    it('should include category emoji for market news', async () => {
      // Arrange
      const newsItem: NewsTable = {
        id: '123',
        title: 'Market News',
        content: 'Content',
        summary: null,
        source: 'Test',
        originalUrl: null,
        publishedAt: null,
        collectedAt: new Date(),
        createdAt: new Date(),
        category: 'market',
        relatedCoins: [],
        postedAt: null,
      };

      // Act
      await service.sendNewsNotification(newsItem);

      // Assert
      const sentMessage = mockBot.api.sendMessage.mock.calls[0][1];
      expect(sentMessage).toContain('📈');
    });

    it('should include category emoji for regulation news', async () => {
      // Arrange
      const newsItem: NewsTable = {
        id: '123',
        title: 'Regulation News',
        content: 'Content',
        summary: null,
        source: 'Test',
        originalUrl: null,
        publishedAt: null,
        collectedAt: new Date(),
        createdAt: new Date(),
        category: 'regulation',
        relatedCoins: [],
        postedAt: null,
      };

      // Act
      await service.sendNewsNotification(newsItem);

      // Assert
      const sentMessage = mockBot.api.sendMessage.mock.calls[0][1];
      expect(sentMessage).toContain('⚖️');
    });

    it('should include related coins in message', async () => {
      // Arrange
      const newsItem: NewsTable = {
        id: '123',
        title: 'Crypto News',
        content: 'Content',
        summary: null,
        source: 'Test',
        originalUrl: null,
        publishedAt: null,
        collectedAt: new Date(),
        createdAt: new Date(),
        category: null,
        relatedCoins: ['BTC', 'ETH', 'SOL'],
        postedAt: null,
      };

      // Act
      await service.sendNewsNotification(newsItem);

      // Assert
      const sentMessage = mockBot.api.sendMessage.mock.calls[0][1];
      expect(sentMessage).toContain('BTC, ETH, SOL');
    });

    it('should include original URL when available', async () => {
      // Arrange
      const newsItem: NewsTable = {
        id: '123',
        title: 'News',
        content: 'Content',
        summary: null,
        source: 'Test',
        originalUrl: 'https://example.com/news',
        publishedAt: null,
        collectedAt: new Date(),
        createdAt: new Date(),
        category: null,
        relatedCoins: [],
        postedAt: null,
      };

      // Act
      await service.sendNewsNotification(newsItem);

      // Assert
      const sentMessage = mockBot.api.sendMessage.mock.calls[0][1];
      expect(sentMessage).toContain('https://example.com/news');
      expect(sentMessage).toContain('원문 보기');
    });
  });

  describe('priority determination', () => {
    it('should mark high impact news as urgent', async () => {
      // Arrange
      const newsItem: NewsTable = {
        id: '123',
        title: 'Important News',
        content: 'Content',
        summary: null,
        source: 'Test',
        originalUrl: null,
        publishedAt: null,
        collectedAt: new Date(),
        createdAt: new Date(),
        category: 'market',
        relatedCoins: [],
        impactDirection: 'bullish',
        impactStrength: 'high',
        postedAt: null,
      };

      // Act
      await service.sendNewsNotification(newsItem);

      // Assert
      const sentMessage = mockBot.api.sendMessage.mock.calls[0][1];
      expect(sentMessage).toContain('🚨');
    });

    it('should mark security category as high priority', async () => {
      // Arrange
      const newsItem: NewsTable = {
        id: '123',
        title: 'Hack News',
        content: 'Content',
        summary: null,
        source: 'Test',
        originalUrl: null,
        publishedAt: null,
        collectedAt: new Date(),
        createdAt: new Date(),
        category: 'security',
        relatedCoins: [],
        postedAt: null,
      };

      // Act
      await service.sendNewsNotification(newsItem);

      // Assert
      const sentMessage = mockBot.api.sendMessage.mock.calls[0][1];
      expect(sentMessage).toContain('⚠️');
    });

    it('should mark BTC/ETH news as high priority', async () => {
      // Arrange
      const newsItem: NewsTable = {
        id: '123',
        title: 'Bitcoin News',
        content: 'Content',
        summary: null,
        source: 'Test',
        originalUrl: null,
        publishedAt: null,
        collectedAt: new Date(),
        createdAt: new Date(),
        category: null,
        relatedCoins: ['BTC'],
        postedAt: null,
      };

      // Act
      await service.sendNewsNotification(newsItem);

      // Assert
      const sentMessage = mockBot.api.sendMessage.mock.calls[0][1];
      expect(sentMessage).toContain('⚠️');
    });
  });
});
