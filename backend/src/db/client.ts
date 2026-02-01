import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.js';
import { config } from '../lib/env.js';
import { createLogger } from '../lib/logger.js';

const logger = createLogger('Database');

// Create PostgreSQL connection
const connectionString = config.DATABASE_URL;

// Query logging in development
const queryLogging = config.NODE_ENV === 'development';

const client = postgres(connectionString, {
  max: 10,
  idle_timeout: 20,
  connect_timeout: 10,
  debug: queryLogging ? (connectionId, query, params) => {
    logger.debug('SQL Query', { connectionId, query, params });
  } : undefined,
});

// Create Drizzle instance
export const db = drizzle(client, { schema });

// Export for use in services
export { schema };

// Health check function
export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await client`SELECT 1`;
    logger.info('Database connection healthy');
    return true;
  } catch (error) {
    logger.error('Database connection failed', error);
    return false;
  }
}

// Graceful shutdown
export async function closeDatabaseConnection(): Promise<void> {
  try {
    await client.end();
    logger.info('Database connection closed');
  } catch (error) {
    logger.error('Error closing database connection', error);
  }
}
