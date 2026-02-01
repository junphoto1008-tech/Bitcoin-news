import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { cors } from 'hono/cors';
import { config } from './lib/env.js';
import { checkDatabaseConnection } from './db/client.js';
import newsRoutes from './routes/news.js';

const app = new Hono();

// Middleware
app.use('*', logger());
app.use('*', cors({
  origin: ['http://localhost:3000', 'https://localhost:3000'],
  credentials: true,
}));

// Health check
app.get('/health', async (c) => {
  const dbHealthy = await checkDatabaseConnection();
  const status = dbHealthy ? 'ok' : 'degraded';

  return c.json({
    status,
    timestamp: new Date().toISOString(),
    database: dbHealthy ? 'connected' : 'disconnected',
  });
});

// API routes
app.get('/api', (c) => {
  return c.json({
    name: 'Bitcoin News API',
    version: '1.0.0',
    endpoints: {
      news: '/api/news',
      summary: '/api/news/summary',
      health: '/health',
    },
  });
});

// Mount news routes
app.route('/', newsRoutes);

// Start server
const port = config.PORT;
console.log(`Server starting on port ${port}...`);
console.log(`Environment: ${config.NODE_ENV}`);
console.log(`Database: ${config.DATABASE_URL ? 'Configured' : 'Not configured'}`);

export default {
  port,
  fetch: app.fetch,
};
