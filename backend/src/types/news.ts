/**
 * News domain types
 *
 * Core types for the news entity and related operations.
 */

/**
 * News category classification
 */
export type NewsCategory =
  | 'market'      // General market trends
  | 'exchange'    // Exchange-related news
  | 'regulation'  // Regulatory updates
  | 'defi'        // DeFi protocols
  | 'nft'         // NFT and digital collectibles
  | 'technology'  // Tech updates, forks, upgrades
  | 'security';   // Hacks, exploits, security

/**
 * Market impact direction
 */
export type ImpactDirection = 'bullish' | 'bearish' | 'neutral';

/**
 * Market impact strength
 */
export type ImpactStrength = 'high' | 'medium' | 'low';

/**
 * AI-generated market impact analysis
 */
export interface ImpactAnalysis {
  direction: ImpactDirection;
  strength: ImpactStrength;
  targetCoins: string[];
  reasoning: string;
}

/**
 * Raw news item from external source
 */
export interface RawNews {
  title: string;
  content: string | null;
  source: string;
  originalUrl: string;
  publishedAt: Date | null;
}

/**
 * Complete news entity with AI-generated content
 */
export interface News {
  id: string;
  title: string;
  content: string | null;
  summary: string | null;
  source: string;
  originalUrl: string;
  publishedAt: Date | null;
  collectedAt: Date;
  category: NewsCategory | null;
  impactAnalysis: ImpactAnalysis | null;
  relatedCoins: string[];
  postedAt: Date | null;
  createdAt: Date;
}

/**
 * News collection result
 */
export interface CollectionResult {
  totalCollected: number;
  duplicatesFound: number;
  newItems: number;
  errors: Array<{
    source: string;
    error: string;
  }>;
}

/**
 * AI summary result
 */
export interface SummaryResult {
  summary: string;
  relatedCoins: string[];
  category: NewsCategory;
}

/**
 * Pagination parameters
 */
export interface PaginationParams {
  page: number;
  limit: number;
}

/**
 * Paginated response
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * News filter parameters
 */
export interface NewsFilter {
  coin?: string;
  category?: NewsCategory;
  startDate?: Date;
  endDate?: Date;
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
 * Notification priority
 */
export type NotificationPriority = 'urgent' | 'high' | 'normal' | 'low';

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
 * News source interface
 *
 * Defines the contract for external news sources
 */
export interface NewsSource {
  name: string;
  fetch(): Promise<RawNews[]>;
}
