import { z } from 'zod';

// Environment variable schema with validation
const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().url('Invalid DATABASE_URL format'),

  // API Keys
  OPENAI_API_KEY: z.string().min(1, 'OPENAI_API_KEY is required'),
  ANTHROPIC_API_KEY: z.string().min(1, 'ANTHROPIC_API_KEY is required').optional(),

  // Server
  PORT: z.string().default('3001').transform((val) => parseInt(val, 10)).pipe(z.number().min(1).max(65535)),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

  // News Sources (Phase 2)
  COINMARKETCAP_API_KEY: z.string().optional(),
  CRYPTOCOMPARE_API_KEY: z.string().optional(),

  // Telegram (Phase 2)
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  TELEGRAM_CHAT_ID: z.string().optional(),
  TELEGRAM_WEBHOOK_SECRET: z.string().optional(),

  // Blog Output (Phase 2)
  BLOG_OUTPUT_DIR: z.string().default('./blog-posts'),
  BLOG_AUTHOR: z.string().default('Bitcoin News Bot'),

  // Volume Monitor (Phase 2)
  VOLUME_CHECK_INTERVAL_MINUTES: z.string().default('5').transform(Number),
  VOLUME_SURGE_THRESHOLD: z.string().default('50').transform(Number),

  // Email (Phase 3)
  RESEND_API_KEY: z.string().optional(),
});

// Export validated environment variables
export const config = envSchema.parse(process.env);

// Export type for use in other modules
export type Config = z.infer<typeof envSchema>;
