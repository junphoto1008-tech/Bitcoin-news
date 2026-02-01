# Blog Post Generation Service

## Overview

The Blog Post Generator Service automatically creates markdown blog posts from collected cryptocurrency news. It supports:

1. **Individual Blog Posts** - Generate MDX files for individual news items
2. **Daily Summary** - Comprehensive daily summary of top news with AI-generated analysis
3. **Weekly Summary** - Weekly recap with categorized news and market impact analysis

## Features

### Individual Blog Posts

- **MDX Format** - Posts are generated with frontmatter metadata for static site generators
- **Automatic Tagging** - Extracts related coins and categories as tags
- **Impact Analysis** - Includes market impact direction and strength
- **Source Links** - Automatically links back to original news sources

### Daily/Weekly Summaries

- **AI-Generated Intros** - Uses OpenAI GPT-4o-mini to create compelling summaries
- **Categorized News** - Groups news by category (Market, Regulation, DeFi, etc.)
- **Market Impact Analysis** - Shows bullish/bearish/neutral news distribution
- **Related Coins** - Lists most mentioned coins in the period
- **Korean Language** - All summaries are generated in Korean

## API Endpoints

### Generate Blog Posts

```
POST /api/news/blog/generate
```

#### Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `type` | string | `recent` | Generation type: `recent`, `daily`, or `weekly` |
| `hours` | number | `24` | Number of hours to look back (for `recent` type) |
| `limit` | number | `10` | Maximum posts to generate (for `recent` type) |
| `date` | string | today | Target date in ISO 8601 format (for `daily`/`weekly`) |

#### Examples

**Generate recent posts:**
```bash
curl -X POST "http://localhost:3001/api/news/blog/generate?type=recent&hours=24&limit=10"
```

**Generate daily summary for today:**
```bash
curl -X POST "http://localhost:3001/api/news/blog/generate?type=daily"
```

**Generate daily summary for specific date:**
```bash
curl -X POST "http://localhost:3001/api/news/blog/generate?type=daily&date=2024-01-15"
```

**Generate weekly summary:**
```bash
curl -X POST "http://localhost:3001/api/news/blog/generate?type=weekly"
```

#### Responses

**Recent posts:**
```json
{
  "type": "recent",
  "generated": 5,
  "files": [
    "./blog-posts/2024-01-15-news-title.mdx",
    "./blog-posts/2024-01-15-another-news.mdx"
  ]
}
```

**Daily summary:**
```json
{
  "type": "daily",
  "date": "2024-01-15",
  "filepath": "./blog-posts/2024-01-15-daily.md"
}
```

**Weekly summary:**
```json
{
  "type": "weekly",
  "date": "2024-01-15",
  "filepath": "./blog-posts/2024-W03-weekly.md"
}
```

## Output Format

### Daily Summary Structure

```markdown
# 비트코인 뉴스 일일 요약 - 2024-01-15

## 요약
[AI-generated daily summary with market overview]

## 시장 영향 분석
| 방향 | 개수 |
|------|------|
| 강세 (Bullish) | 12 |
| 약세 (Bearish) | 5 |
| 중립 (Neutral) | 3 |

**전체적인 시장 심리: 강세 (Bullish)**

## 주요 뉴스

### 시장동향
#### Bitcoin reaches new all-time high
요약 내용...
관련 코인: BTC, ETH
[원문 보기](url)

### 규제
#### SEC approves Bitcoin ETF
요약 내용...
관련 코인: BTC
[원문 보기](url)

### DeFi
#### DeFi protocol TVL increases
요약 내용...
관련 코인: UNI, AAVE
[원문 보기](url)

## 관련 코인
- BTC
- ETH
- SOL
- UNI

---
*자동 생성됨: 2024-01-15T12:00:00Z*
*이 요약은 AI를 통해 생성되었으며, 정확성을 보장하지 않습니다.*
```

### Weekly Summary Structure

```markdown
# 비트코인 뉴스 주간 요약 - 2024-01-15

## 기간
2024-01-08 ~ 2024-01-15

## 요약
[AI-generated weekly summary with market overview]

## 시장 영향 분석
| 방향 | 개수 |
|------|------|
| 강세 (Bullish) | 45 |
| 약세 (Bearish) | 20 |
| 중립 (Neutral) | 15 |

**전체적인 시장 심리: 강세 (Bullish)**

## 주요 뉴스
[Same structure as daily summary, but with more news items]

## 관련 코인
[Most mentioned coins during the week]
```

## Configuration

### Environment Variables

```bash
# Blog output directory
BLOG_OUTPUT_DIR=./blog-posts

# Blog post author
BLOG_AUTHOR=Bitcoin News Bot

# Draft mode (true/false)
BLOG_DEFAULT_DRAFT=true

# OpenAI API key for AI summaries
OPENAI_API_KEY=your_openai_api_key
```

### Service Options

```typescript
const generator = new BlogPostGenerator({
  outputDir: './blog-posts',
  author: 'Bitcoin News Bot',
  defaultDraft: true,
  summaryLength: 3,
});
```

## Programmatic Usage

### Generate Daily Summary

```typescript
import { BlogPostGenerator } from './services/blog-post-generator.service.js';

const generator = new BlogPostGenerator({
  outputDir: './blog-posts',
});

// Generate for today
const filepath = await generator.generateDailySummary();

// Generate for specific date
const targetDate = new Date('2024-01-15');
const filepath = await generator.generateDailySummary(targetDate);
```

### Generate Weekly Summary

```typescript
// Generate for current week
const filepath = await generator.generateWeeklySummary();

// Generate for specific week ending date
const targetDate = new Date('2024-01-15');
const filepath = await generator.generateWeeklySummary(targetDate);
```

### Generate Individual Posts

```typescript
// Generate from news ID
const filepath = await generator.generateFromNewsId(newsId);

// Generate recent unposted news
const files = await generator.generateRecentPosts(24, 10);
```

## Integration with News Aggregator

The blog generator is automatically integrated with the `NewsAggregatorService`:

```typescript
import { NewsAggregatorService } from './services/news-aggregator.service.js';

const aggregator = new NewsAggregatorService({
  enableBlog: true,
  blogOutputDir: './blog-posts',
});

// Run complete aggregation pipeline
const result = await aggregator.aggregate();
// result.blogPostsCreated will contain the count

// Access blog generator directly
const blogGenerator = aggregator.getBlogGenerator();
const filepath = await blogGenerator.generateDailySummary();
```

## Scheduling

Use cron jobs or schedulers to automatically generate summaries:

### Example Cron Jobs

```bash
# Daily summary at 6 PM KST every day
0 9 * * * curl -X POST "http://localhost:3001/api/news/blog/generate?type=daily"

# Weekly summary at 6 PM KST every Sunday
0 9 * * 0 curl -X POST "http://localhost:3001/api/news/blog/generate?type=weekly"
```

### Example Node-Cron

```typescript
import cron from 'node-cron';

// Daily summary at 6 PM
cron.schedule('0 18 * * *', async () => {
  const response = await fetch('http://localhost:3001/api/news/blog/generate?type=daily', {
    method: 'POST',
  });
  const result = await response.json();
  console.log('Daily summary generated:', result.filepath);
});

// Weekly summary every Sunday at 6 PM
cron.schedule('0 18 * * 0', async () => {
  const response = await fetch('http://localhost:3001/api/news/blog/generate?type=weekly', {
    method: 'POST',
  });
  const result = await response.json();
  console.log('Weekly summary generated:', result.filepath);
});
```

## AI Summary Configuration

The AI summary service uses OpenAI GPT-4o-mini by default. You can customize:

```typescript
import { AISummaryService } from './services/ai-summary.service.js';

const aiService = new AISummaryService({
  apiKey: process.env.OPENAI_API_KEY,
  model: 'gpt-4o-mini', // or 'gpt-4o' for higher quality
  maxTokens: 500,
});
```

### Summary Quality

- **GPT-4o-mini**: Fast, cost-effective, good quality for summaries
- **GPT-4o**: Higher quality, more nuanced analysis, higher cost

## Error Handling

The service includes robust error handling:

1. **No News Found** - Returns error when no news exists for the period
2. **AI Failures** - Falls back to simple text summaries when AI fails
3. **File System Errors** - Creates directories recursively, handles permission errors
4. **Database Errors** - Logs errors and continues with available data

## File Naming Convention

- **Individual Posts**: `YYYY-MM-DD-slug.mdx`
- **Daily Summaries**: `YYYY-MM-DD-daily.md`
- **Weekly Summaries**: `YYYY-WWW-weekly.md` (ISO week number)

## Testing

Run the test suite:

```bash
npm test -- blog-post-generator.test.ts
```

Run with coverage:

```bash
npm run test:coverage
```

## Troubleshooting

### No Generated Files

- Check if news exists in the database for the target period
- Verify `BLOG_OUTPUT_DIR` is writable
- Check logs for error messages

### AI Summaries Missing

- Verify `OPENAI_API_KEY` is set correctly
- Check API key has sufficient credits
- Review AI service logs for API errors

### Database Query Errors

- Verify database connection is working
- Check `published_at` dates are within query range
- Ensure news items have `category` and `impact_direction` populated

## Future Enhancements

- [ ] Add multi-language support (English, Chinese)
- [ ] Include price charts in summaries
- [ ] Generate newsletter-ready HTML format
- [ ] Add social media sharing snippets
- [ ] Support custom summary templates
- [ ] Add RSS feed generation
- [ ] Include sentiment score visualization
