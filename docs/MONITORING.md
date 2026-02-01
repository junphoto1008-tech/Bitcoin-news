# Monitoring & Health Checks Guide

## Overview

This guide covers setting up monitoring, health checks, and logging for the Bitcoin News application.

---

## Health Check Endpoints

### Backend Health Check

**Endpoint**: `GET /health`

**Response (Healthy)**:
```json
{
  "status": "ok",
  "timestamp": "2026-02-01T12:00:00.000Z",
  "database": "connected"
}
```

**Response (Degraded)**:
```json
{
  "status": "degraded",
  "timestamp": "2026-02-01T12:00:00.000Z",
  "database": "disconnected"
}
```

### Testing Health Checks

```bash
# Local
curl http://localhost:3001/health

# Production
curl https://your-backend.railway.app/health
```

---

## Railway Monitoring

### Built-in Metrics

Railway provides automatic monitoring for:

- **CPU Usage**: Percentage of CPU utilized
- **Memory Usage**: RAM consumption
- **Restart Count**: Number of container restarts
- **Network I/O**: Data transfer in/out

### Accessing Logs

```bash
# Using Railway CLI
railway logs

# Follow logs in real-time
railway logs --follow

# Logs for specific service
railway logs --service api
```

### Setting Up Alerts

1. Go to Railway project
2. Click "Settings" → "Notifications"
3. Configure email/Slack alerts for:
   - High CPU usage (>80%)
   - High memory usage (>90%)
   - Failed deployments
   - Health check failures

---

## Vercel Monitoring

### Vercel Analytics

Install Vercel Analytics in the frontend:

```bash
cd frontend
pnpm add @vercel/analytics @vercel/speed-insights
```

Add to `app/layout.tsx`:

```typescript
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
```

### Viewing Metrics

- Go to Vercel project → "Analytics" tab
- View page views, unique visitors, top pages
- Monitor Core Web Vitals (LCP, FID, CLS)

---

## Logging Strategy

### Structured Logging

Use structured logging for production:

```typescript
// backend/src/lib/logger.ts
export const logger = {
  info: (message: string, meta?: Record<string, any>) => {
    console.log(JSON.stringify({
      level: 'info',
      message,
      timestamp: new Date().toISOString(),
      ...meta,
    }));
  },
  error: (message: string, error?: Error) => {
    console.error(JSON.stringify({
      level: 'error',
      message,
      timestamp: new Date().toISOString(),
      error: error?.message,
      stack: error?.stack,
    }));
  },
};
```

### Log Levels

- **INFO**: Normal operations (user actions, API calls)
- **WARN**: Warnings (retryable failures, deprecated usage)
- **ERROR**: Errors (exceptions, failed operations)
- **DEBUG**: Detailed debugging (development only)

---

## Error Tracking (Optional)

### Sentry Setup

For production error tracking, consider using Sentry:

1. Create Sentry account at https://sentry.io
2. Create new project for Node.js
3. Install SDK:

```bash
cd backend
pnpm add @sentry/node
```

4. Initialize in `backend/src/index.ts`:

```typescript
import * as Sentry from '@sentry/node';

if (config.NODE_ENV === 'production') {
  Sentry.init({
    dsn: config.SENTRY_DSN,
    environment: config.NODE_ENV,
    tracesSampleRate: 0.1,
  });
}
```

---

## Performance Monitoring

### Key Metrics to Track

**Backend**:
- Response time (P50, P95, P99)
- Error rate (%)
- Request rate (requests/minute)
- Database query time

**Frontend**:
- First Contentful Paint (FCP)
- Largest Contentful Paint (LCP)
- Cumulative Layout Shift (CLS)
- First Input Delay (FID)

### Setting Performance Budgets

- API response time < 500ms (P95)
- Page load time < 3 seconds
- Error rate < 1%

---

## Uptime Monitoring

### Free Uptime Monitoring Services

1. **UptimeRobot** - https://uptimerobot.com
   - 50 monitors free
   - 5-minute check interval
   - Email/Slack alerts

2. **Pingdom** - https://pingdom.com
   - One monitor free
   - 1-minute check interval
   - SMS alerts (paid)

3. **Checkly** - https://checklyhq.com
   - API monitoring free tier
   - Multi-region checks
   - Scripts for complex monitoring

### Configuring Uptime Checks

Monitor these endpoints:

```
GET https://your-backend.railway.app/health
GET https://your-frontend.vercel.app/
GET https://your-backend.railway.app/api/news
```

Expected responses:
- Status: 200
- Response time: < 1 second
- Contains expected JSON

---

## Database Monitoring

### Railway PostgreSQL

Railway provides automatic database monitoring:

- Connection count
- Query performance
- Storage usage
- Replication lag

### Custom Monitoring

Add database metrics to health check:

```typescript
app.get('/health', async (c) => {
  const dbHealthy = await checkDatabaseConnection();
  const connectionCount = await getConnectionCount();
  const dbSize = await getDatabaseSize();

  return c.json({
    status: dbHealthy ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    database: dbHealthy ? 'connected' : 'disconnected',
    metrics: {
      connections: connectionCount,
      sizeBytes: dbSize,
    },
  });
});
```

---

## Incident Response

### Severity Levels

**P1 - Critical**:
- Complete service outage
- Data loss
- Security breach
- Response time: Immediately

**P2 - High**:
- Major feature broken
- Significant performance degradation
- Response time: Within 1 hour

**P3 - Medium**:
- Minor feature broken
- Slight performance impact
- Response time: Within 4 hours

**P4 - Low**:
- Cosmetic issues
- Documentation errors
- Response time: Within 24 hours

### Runbook Template

```markdown
## Incident: [Title]

### Severity
P[1-4]

### Impact
- Users affected: [number]
- Features affected: [list]
- Start time: [timestamp]

### Diagnosis
- Symptoms: [description]
- Root cause: [analysis]

### Resolution
- Actions taken: [steps]
- Resolution time: [timestamp]
- Prevention: [future steps]

### Communication
- Status page: [updated]
- User notification: [sent]
```

---

## Cost Monitoring

### Railway Cost Tracking

Railway provides cost estimates in the dashboard:

- Monitor credit usage
- Set usage alerts
- Review resource allocation

### Vercel Cost Tracking

- Check bandwidth usage
- Monitor function execution time
- Review edge function invocations

---

## Checklist

- [ ] Health check endpoint deployed
- [ ] Vercel Analytics installed
- [ ] Railway monitoring configured
- [ ] Structured logging implemented
- [ ] Error tracking setup (optional)
- [ ] Uptime monitoring configured
- [ ] Performance budgets defined
- [ ] Incident response plan created

---

Last Updated: 2026-02-01
