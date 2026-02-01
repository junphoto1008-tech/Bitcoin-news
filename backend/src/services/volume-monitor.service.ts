/**
 * Volume Monitor Service
 *
 * Monitors cryptocurrency trading volume using CoinGecko API.
 * Detects volume surges and triggers alerts when thresholds are exceeded.
 */

import { createLogger } from '../lib/logger.js';
import { db } from '../db/client.js';
import { news } from '../db/schema.js';
import { eq, and, gte, lte, desc } from 'drizzle-orm';

const logger = createLogger('VolumeMonitor');

/**
 * Volume data structure
 */
export interface VolumeData {
  coin: string;
  currentVolume: number;
  previousVolume: number;
  surgePercentage: number;
  priceChange?: number;
  timestamp: Date;
}

/**
 * Coin volume history for database storage
 */
interface CoinVolumeHistory {
  coinSymbol: string;
  volume: number;
  price: number;
  recordedAt: Date;
}

/**
 * Volume monitor configuration
 */
export interface VolumeMonitorConfig {
  checkInterval?: number; // minutes
  surgeThreshold?: number; // percentage (e.g., 50 for 50% increase)
  minVolume?: number; // minimum volume in USD to consider
  coinsToMonitor?: string[]; // coins to monitor (default: top 20)
}

/**
 * Volume Monitor Service
 *
 * Monitors cryptocurrency trading volumes and detects significant surges.
 * Uses CoinGecko API for free volume data without API key.
 */
export class VolumeMonitorService {
  private checkInterval: number;
  private surgeThreshold: number;
  private minVolume: number;
  private coinsToMonitor: string[];
  private volumeHistory: Map<string, CoinVolumeHistory>;
  private timer: NodeJS.Timeout | null = null;

  // CoinGecko ID mapping (symbol -> CoinGecko ID)
  private readonly COIN_ID_MAP: Record<string, string> = {
    BTC: 'bitcoin',
    ETH: 'ethereum',
    USDT: 'tether',
    BNB: 'binancecoin',
    SOL: 'solana',
    XRP: 'ripple',
    USDC: 'usd-coin',
    ADA: 'cardano',
    AVAX: 'avalanche-2',
    DOGE: 'dogecoin',
    DOT: 'polkadot',
    TRX: 'tron',
    LINK: 'chainlink',
    MATIC: 'matic-network',
    SHIB: 'shiba-inu',
    LTC: 'litecoin',
    BCH: 'bitcoin-cash',
    UNI: 'uniswap',
    ATOM: 'cosmos',
    XMR: 'monero',
  };

  constructor(config: VolumeMonitorConfig = {}) {
    this.checkInterval = config.checkInterval || 5; // 5 minutes default
    this.surgeThreshold = config.surgeThreshold || 50; // 50% surge default
    this.minVolume = config.minVolume || 1000000; // $1M minimum volume
    this.coinsToMonitor = config.coinsToMonitor || Object.keys(this.COIN_ID_MAP);
    this.volumeHistory = new Map();

    this.loadHistoryFromDatabase();
  }

  /**
   * Start volume monitoring
   */
  start(): void {
    if (this.timer) {
      logger.warn('Volume monitor already running');
      return;
    }

    logger.info('Starting volume monitor', {
      interval: this.checkInterval,
      threshold: this.surgeThreshold,
      coins: this.coinsToMonitor.length,
    });

    // Check immediately
    this.checkVolumes();

    // Set up recurring checks
    this.timer = setInterval(() => {
      this.checkVolumes();
    }, this.checkInterval * 60 * 1000);
  }

  /**
   * Stop volume monitoring
   */
  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      logger.info('Volume monitor stopped');
    }
  }

  /**
   * Check current volumes and detect surges
   */
  async checkVolumes(): Promise<VolumeData[]> {
    const startTime = Date.now();

    try {
      logger.debug('Checking volumes for monitored coins');

      const surgeData: VolumeData[] = [];
      const coinIds = this.coinsToMonitor
        .slice(0, 20) // CoinGecko free tier limits
        .map((symbol) => this.COIN_ID_MAP[symbol])
        .filter(Boolean);

      // Fetch market data from CoinGecko
      const marketData = await this.fetchCoinGeckoData(coinIds);

      // Process each coin
      for (const item of marketData) {
        const surge = await this.detectSurge(item);

        if (surge) {
          surgeData.push(surge);
          logger.info('Volume surge detected', {
            coin: surge.coin,
            surgePercentage: surge.surgePercentage,
          });
        }
      }

      logger.info('Volume check complete', {
        duration: Date.now() - startTime,
        surgesDetected: surgeData.length,
      });

      return surgeData;
    } catch (error) {
      logger.error('Error checking volumes', error);
      return [];
    }
  }

  /**
   * Detect volume surge for a single coin
   */
  private async detectSurge(
    marketData: CoinGeckoMarketData
  ): Promise<VolumeData | null> {
    const symbol = this.getSymbolFromId(marketData.id);
    if (!symbol) {
      return null;
    }

    const currentVolume = marketData.total_volume;
    const currentPrice = marketData.current_price;

    // Check minimum volume threshold
    if (currentVolume < this.minVolume) {
      return null;
    }

    const previousData = this.volumeHistory.get(symbol);

    if (!previousData) {
      // First check, store history
      this.storeVolumeHistory(symbol, currentVolume, currentPrice);
      return null;
    }

    // Calculate surge percentage
    const surgePercentage =
      ((currentVolume - previousData.volume) / previousData.volume) * 100;

    // Store current volume
    this.storeVolumeHistory(symbol, currentVolume, currentPrice);

    // Check if surge exceeds threshold
    if (surgePercentage >= this.surgeThreshold) {
      // Calculate price change
      const priceChange = previousData.price
        ? ((currentPrice - previousData.price) / previousData.price) * 100
        : undefined;

      return {
        coin: symbol,
        currentVolume,
        previousVolume: previousData.volume,
        surgePercentage,
        priceChange,
        timestamp: new Date(),
      };
    }

    return null;
  }

  /**
   * Store volume history in memory and database
   */
  private async storeVolumeHistory(
    symbol: string,
    volume: number,
    price: number
  ): Promise<void> {
    const history: CoinVolumeHistory = {
      coinSymbol: symbol,
      volume,
      price,
      recordedAt: new Date(),
    };

    this.volumeHistory.set(symbol, history);

    // In production, you would also store this in the database
    // For now, we use in-memory storage
  }

  /**
   * Fetch market data from CoinGecko API
   */
  private async fetchCoinGeckoData(
    coinIds: string[]
  ): Promise<CoinGeckoMarketData[]> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const ids = coinIds.join(',');
      const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}&order=volume_desc&per_page=${coinIds.length}&page=1&sparkline=false`;

      const response = await fetch(url, {
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        if (response.status === 429) {
          logger.warn('CoinGecko API rate limit exceeded');
          return [];
        }
        throw new Error(`CoinGecko API returned ${response.status}`);
      }

      const data = await response.json() as CoinGeckoMarketData[];

      return data;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        logger.error('CoinGecko API request timeout');
      } else {
        logger.error('Error fetching from CoinGecko', error);
      }
      return [];
    }
  }

  /**
   * Get symbol from CoinGecko ID
   */
  private getSymbolFromId(coinGeckoId: string): string | null {
    for (const [symbol, id] of Object.entries(this.COIN_ID_MAP)) {
      if (id === coinGeckoId) {
        return symbol;
      }
    }
    return null;
  }

  /**
   * Load historical data from database
   * In production, this would load from a volume_history table
   */
  private async loadHistoryFromDatabase(): Promise<void> {
    // For now, start with empty history
    // In production, load from database:
    // const history = await db.select().from(volumeHistory).orderBy(desc(volumeHistory.recordedAt));
    logger.debug('Volume history initialized (empty)');
  }

  /**
   * Get current volume history
   */
  getVolumeHistory(): Map<string, CoinVolumeHistory> {
    return new Map(this.volumeHistory);
  }

  /**
   * Add coin to monitoring list
   */
  addCoin(symbol: string): boolean {
    const upperSymbol = symbol.toUpperCase();

    if (this.COIN_ID_MAP[upperSymbol]) {
      if (!this.coinsToMonitor.includes(upperSymbol)) {
        this.coinsToMonitor.push(upperSymbol);
        logger.info('Added coin to monitoring', { coin: upperSymbol });
        return true;
      }
      return false;
    }

    logger.warn('Cannot add coin - not in CoinGecko mapping', { coin: symbol });
    return false;
  }

  /**
   * Remove coin from monitoring list
   */
  removeCoin(symbol: string): boolean {
    const index = this.coinsToMonitor.indexOf(symbol.toUpperCase());

    if (index > -1) {
      this.coinsToMonitor.splice(index, 1);
      this.volumeHistory.delete(symbol.toUpperCase());
      logger.info('Removed coin from monitoring', { coin: symbol });
      return true;
    }

    return false;
  }

  /**
   * Update surge threshold
   */
  setSurgeThreshold(threshold: number): void {
    if (threshold < 0 || threshold > 1000) {
      throw new Error('Threshold must be between 0 and 1000');
    }

    this.surgeThreshold = threshold;
    logger.info('Surge threshold updated', { threshold });
  }

  /**
   * Update check interval
   */
  setCheckInterval(minutes: number): void {
    if (minutes < 1 || minutes > 60) {
      throw new Error('Interval must be between 1 and 60 minutes');
    }

    this.checkInterval = minutes;

    // Restart timer if running
    if (this.timer) {
      this.stop();
      this.start();
    }

    logger.info('Check interval updated', { interval: minutes });
  }

  /**
   * Get monitoring status
   */
  getStatus(): {
    isRunning: boolean;
    interval: number;
    threshold: number;
    coinsMonitored: number;
    volumeHistorySize: number;
  } {
    return {
      isRunning: this.timer !== null,
      interval: this.checkInterval,
      threshold: this.surgeThreshold,
      coinsMonitored: this.coinsToMonitor.length,
      volumeHistorySize: this.volumeHistory.size,
    };
  }
}

/**
 * CoinGecko market data structure
 */
interface CoinGeckoMarketData {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  market_cap: number;
  total_volume: number;
  price_change_percentage_24h?: number;
}
