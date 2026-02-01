import OpenAI from 'openai';
import { createLogger } from '../lib/logger.js';
import type { SummaryResult, NewsCategory } from '../types/news.js';

const logger = createLogger('AISummaryService');

/**
 * Korean to English category mapping
 */
const CATEGORY_MAP: Record<string, NewsCategory> = {
  '시장동향': 'market',
  '시장': 'market',
  'market': 'market',
  '규제': 'regulation',
  'regulation': 'regulation',
  '거래소': 'exchange',
  'exchange': 'exchange',
  'DeFi': 'defi',
  'defi': 'defi',
  'NFT': 'nft',
  'nft': 'nft',
  '기술': 'technology',
  'technology': 'technology',
  '보안': 'security',
  'security': 'security',
};

/**
 * AI Summary Service Options
 */
export interface AISummaryServiceOptions {
  apiKey?: string;
  model?: string;
  maxTokens?: number;
}

/**
 * AI Summary Service
 *
 * Generates Korean summaries of cryptocurrency news
 * using OpenAI GPT-4.1 API.
 */
export class AISummaryService {
  private client: OpenAI;
  private model: string;
  private maxTokens: number;

  constructor(options: AISummaryServiceOptions = {}) {
    const apiKey = options.apiKey || process.env.OPENAI_API_KEY;

    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is required for AISummaryService');
    }

    this.client = new OpenAI({ apiKey });
    this.model = options.model || 'gpt-4o-mini';
    this.maxTokens = options.maxTokens || 500;
  }

  /**
   * Generate Korean summary from news title and content
   *
   * @param title - News title
   * @param content - News content (can be null)
   * @returns Summary result with summary, coins, and category
   */
  async generateSummary(title: string, content: string | null): Promise<SummaryResult> {
    try {
      // Truncate content if too long (2000 words max for cost optimization)
      const truncatedContent = this.truncateContent(content, 2000);

      // Build the prompt
      const prompt = this.buildSummaryPrompt(title, truncatedContent);

      logger.debug('Sending request to OpenAI', {
        title,
        contentLength: truncatedContent?.length || 0,
      });

      // Call OpenAI API
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: this.getSystemPrompt(),
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: this.maxTokens,
      });

      const aiResponse = response.choices[0]?.message?.content || '';

      logger.info('AI summary generated', {
        title,
        responseLength: aiResponse.length,
      });

      // Parse the response
      return this.parseSummaryResponse(aiResponse);
    } catch (error) {
      logger.error('Error generating AI summary', error, { title });

      // Return fallback result
      return this.getFallbackSummary(title);
    }
  }

  /**
   * Get the system prompt for GPT-4
   */
  private getSystemPrompt(): string {
    return `당신은 암호화폐 뉴스 요약 전문가입니다.

다음 지침을 따라주세요:
1. 뉴스를 한국어 3문장 이내로 요약하세요
2. 금융/투자 관점에서 영향을 고려하세요
3. 전문 용어는 쉽게 풀어서 설명하세요
4. 관련 암호화폐 심볼을 모두 추출하세요 (BTC, ETH, SOL 등)
5. 뉴스를 적절한 카테고리로 분류하세요

카테고리:
- 시장동향: 일반적인 시장 트렌드
- 규제: 규제 관련 뉴스
- 거래소: 거래소 관련 뉴스
- DeFi: 탈중앙화 금융
- NFT: NFT 및 디지털 수집품
- 기술: 기술 업데이트, 포크, 업그레이드
- 보안: 해킹, 익스플로잇, 보안

출력 형식:
[요약본 1-3문장]

관련코인: BTC, ETH, SOL
카테고리: 시장동향`;
  }

  /**
   * Build the user prompt from title and content
   */
  private buildSummaryPrompt(title: string, content: string | null): string {
    if (content) {
      return `제목: ${title}

내용: ${content}

위 뉴스를 요약해주세요.`;
    }

    return `제목: ${title}

위 뉴스를 요약해주세요.`;
  }

  /**
   * Parse AI response into structured result
   */
  parseSummaryResponse(response: string): SummaryResult {
    // Default values
    const result: SummaryResult = {
      summary: '',
      relatedCoins: [],
      category: 'market',
    };

    // Extract summary (everything before "관련코인" or end)
    const summaryMatch = response.split(/관련코인|카테고리/)[0]?.trim();
    if (summaryMatch) {
      result.summary = summaryMatch;
    }

    // Extract coin symbols after "관련코인:"
    const coinMatch = response.match(/관련코인:\s*([^\n]+)/);
    if (coinMatch) {
      const coins = coinMatch[1]
        .split(',')
        .map((c) => c.trim().toUpperCase())
        .filter((c) => c.length >= 2 && c.length <= 10 && /^[A-Z0-9]+$/.test(c));
      result.relatedCoins = coins;
    }

    // Extract category after "카테고리:"
    const categoryMatch = response.match(/카테고리:\s*([^\n]+)/);
    if (categoryMatch) {
      const category = categoryMatch[1].trim();
      result.category = CATEGORY_MAP[category] || 'market';
    }

    return result;
  }

  /**
   * Truncate content to specified word count
   */
  private truncateContent(content: string | null, maxWords: number): string | null {
    if (!content) {
      return null;
    }

    const words = content.split(/\s+/);
    if (words.length <= maxWords) {
      return content;
    }

    return words.slice(0, maxWords).join(' ');
  }

  /**
   * Get fallback summary when API fails
   */
  private getFallbackSummary(title: string): SummaryResult {
    return {
      summary: `${title}\n\n요약을 생성할 수 없습니다. 나중에 다시 시도해주세요.`,
      relatedCoins: [],
      category: 'market',
    };
  }

  /**
   * Generate summary in batch for multiple news items
   *
   * @param items - Array of {title, content} objects
   * @returns Array of summary results
   */
  async generateBatchSummary(
    items: Array<{ title: string; content: string | null }>
  ): Promise<SummaryResult[]> {
    logger.info('Starting batch summary generation', { count: items.length });

    const results: SummaryResult[] = [];

    // Process sequentially to avoid rate limiting
    for (const item of items) {
      const result = await this.generateSummary(item.title, item.content);
      results.push(result);

      // Small delay between requests
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    logger.info('Batch summary generation complete', { count: results.length });

    return results;
  }
}
