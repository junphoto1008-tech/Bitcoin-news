/**
 * Structured logger for Bitcoin News API
 *
 * Provides consistent logging format with:
 * - Timestamp (ISO 8601)
 * - Log level
 * - Context/module
 * - Structured data
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  [key: string]: unknown;
}

class Logger {
  private context: string;

  constructor(context: string) {
    this.context = context;
  }

  private formatMessage(level: LogLevel, message: string, data?: LogContext): string {
    const timestamp = new Date().toISOString();
    const baseLog = {
      timestamp,
      level: level.toUpperCase(),
      context: this.context,
      message,
      ...data,
    };

    return JSON.stringify(baseLog);
  }

  debug(message: string, data?: LogContext): void {
    if (process.env.NODE_ENV === 'development') {
      console.debug(this.formatMessage('debug', message, data));
    }
  }

  info(message: string, data?: LogContext): void {
    console.info(this.formatMessage('info', message, data));
  }

  warn(message: string, data?: LogContext): void {
    console.warn(this.formatMessage('warn', message, data));
  }

  error(message: string, error?: Error | unknown, data?: LogContext): void {
    const errorData = {
      ...data,
      ...(error instanceof Error && {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        },
      }),
    };
    console.error(this.formatMessage('error', message, errorData));
  }
}

/**
 * Create a logger instance for a specific context/module
 *
 * @param context - Module or context name for the logger
 * @returns Logger instance
 *
 * @example
 * ```typescript
 * const logger = createLogger('NewsCollector');
 * logger.info('Starting news collection', { source: 'CoinMarketCap' });
 * ```
 */
export function createLogger(context: string): Logger {
  return new Logger(context);
}
