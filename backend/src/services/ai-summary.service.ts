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

  /**
   * Generate daily/weekly summary intro from news items
   *
   * @param type - 'daily' or 'weekly'
   * @param newsItems - Array of news items to summarize
   * @param date - Target date for the summary
   * @returns Generated summary intro text
   */
  async generateSummaryIntro(
    type: 'daily' | 'weekly',
    newsItems: Array<{ title: string; summary?: string | null; category?: string | null; relatedCoins?: string[] | null }>,
    date: Date
  ): Promise<string> {
    try {
      const periodLabel = type === 'daily' ? '오늘' : '이번 주';
      const dateStr = date.toISOString().split('T')[0];

      // Build context for AI
      const context = this.buildSummaryContext(type, newsItems, date);

      // Build the prompt
      const prompt = `
${periodLabel} 비트코인 뉴스 요약 생성

날짜: ${dateStr}
뉴스 수: ${newsItems.length}개

${context}

위 정보를 바탕으로 ${periodLabel} 비트코인 뉴스 요약을 작성해주세요.

요약 형식:
1. 전체적인 시장 분위기 (강세/약세/중립)
2. 주요 이슈 2-3개
3. 주요 영향을 받은 코인
4. 투자자 관점에서의 요약

한국어로 3-5문장으로 작성해주세요.
`;

      logger.debug('Sending summary intro request to OpenAI', {
        type,
        newsCount: newsItems.length,
        date: dateStr,
      });

      // Call OpenAI API
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: this.getSummaryIntroSystemPrompt(),
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 800,
      });

      const aiResponse = response.choices[0]?.message?.content || '';

      logger.info('Summary intro generated', {
        type,
        date: dateStr,
        responseLength: aiResponse.length,
      });

      return aiResponse.trim();
    } catch (error) {
      logger.error('Error generating summary intro', error, { type, date });
      return this.getFallbackSummaryIntro(type, newsItems.length);
    }
  }

  /**
   * Get system prompt for summary intro generation
   */
  private getSummaryIntroSystemPrompt(): string {
    return `당신은 암호화폐 시장 분석가입니다.

다음 지침을 따라주세요:
1. 시장의 전체적인 흐름을 파악하세요
2. 강세/약세 요인을 식별하세요
3. 주요 뉴스와 그 영향을 분석하세요
4. 투자자에게 유용한 인사이트를 제공하세요

출력 형식:
- 한국어로 3-5문장
- 간결하고 명확하게
- 투자 관점에서 작성`;
  }

  /**
   * Build summary context from news items
   */
  private buildSummaryContext(
    type: 'daily' | 'weekly',
    newsItems: Array<{ title: string; summary?: string | null; category?: string | null; relatedCoins?: string[] | null }>,
    date: Date
  ): string {
    const lines: string[] = [];

    // Count by category
    const categoryCounts = new Map<string, number>();
    for (const item of newsItems) {
      const cat = item.category || 'market';
      categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
    }

    lines.push('카테고리별 뉴스 분포:');
    for (const [category, count] of categoryCounts.entries()) {
      const label = this.translateCategory(category);
      lines.push(`- ${label}: ${count}개`);
    }
    lines.push('');

    // Extract related coins
    const coinCounts = new Map<string, number>();
    for (const item of newsItems) {
      if (item.relatedCoins) {
        for (const coin of item.relatedCoins) {
          coinCounts.set(coin, (coinCounts.get(coin) || 0) + 1);
        }
      }
    }

    const topCoins = Array.from(coinCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    if (topCoins.length > 0) {
      lines.push('주요 관련 코인:');
      for (const [coin, count] of topCoins) {
        lines.push(`- ${coin}: ${count}개 뉴스`);
      }
      lines.push('');
    }

    // Top headlines
    lines.push('주요 헤드라인:');
    const topNews = newsItems.slice(0, 10);
    topNews.forEach((item, index) => {
      lines.push(`${index + 1}. ${item.title}`);
      if (item.summary) {
        const shortSummary = item.summary.split('\n')[0].substring(0, 100);
        lines.push(`   ${shortSummary}${item.summary.length > 100 ? '...' : ''}`);
      }
    });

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
   * Get fallback summary intro when API fails
   */
  private getFallbackSummaryIntro(type: 'daily' | 'weekly', newsCount: number): string {
    const period = type === 'daily' ? '오늘' : '이번 주';
    return `${period} ${newsCount}개의 주요 뉴스를 정리했습니다. 시장의 주요 이슈와 뉴스를 확인하세요.`;
  }

  /**
   * Generate market impact conclusion
   *
   * @param bullishCount - Number of bullish news
   * @param bearishCount - Number of bearish news
   * @param neutralCount - Number of neutral news
   * @returns Generated conclusion text
   */
  async generateMarketImpactConclusion(
    bullishCount: number,
    bearishCount: number,
    neutralCount: number
  ): Promise<string> {
    try {
      const total = bullishCount + bearishCount + neutralCount;
      const bullishPct = total > 0 ? Math.round((bullishCount / total) * 100) : 0;
      const bearishPct = total > 0 ? Math.round((bearishCount / total) * 100) : 0;
      const neutralPct = total > 0 ? Math.round((neutralCount / total) * 100) : 0;

      const sentiment =
        bullishCount > bearishCount ? '강세' :
        bearishCount > bullishCount ? '약세' : '중립';

      const prompt = `
다음 시장 영향 분석 데이터를 바탕으로 결론을 작성해주세요.

강세 뉴스: ${bullishCount}개 (${bullishPct}%)
약세 뉴스: ${bearishCount}개 (${bearishPct}%)
중립 뉴스: ${neutralCount}개 (${neutralPct}%)

전체적인 시장 심리: ${sentiment}

위 데이터를 바탕으로 시장 영향 분석 결론을 작성해주세요.
한국어로 2-3문장으로 간결하게 작성해주세요.
`;

      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: '당신은 암호화폐 시장 분석가입니다. 간결하고 명확한 결론을 작성하세요.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 500,
      });

      return response.choices[0]?.message?.content?.trim() ||
        `시장은 전반적으로 ${sentiment}적인 흐름을 보이고 있습니다. 강세 요인 ${bullishCount}개, 약세 요인 ${bearishCount}개가 있습니다.`;
    } catch (error) {
      logger.error('Error generating market impact conclusion', error);
      const sentiment =
        bullishCount > bearishCount ? '강세' :
        bearishCount > bullishCount ? '약세' : '중립';
      return `시장은 전반적으로 ${sentiment}적인 흐름을 보이고 있습니다.`;
    }
  }
}
