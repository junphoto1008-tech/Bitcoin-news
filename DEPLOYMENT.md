# Bitcoin News - Deployment Guide

## Production Deployment Configuration

This guide covers deploying the Bitcoin News application to production.

---

## Architecture Overview

```
┌─────────────────┐         ┌─────────────────┐         ┌─────────────────┐
│   Frontend      │         │    Backend      │         │   Database      │
│   (Vercel)      │────────▶│   (Railway)     │────────▶│ (Railway/Supa-  │
│   Next.js 15    │  API    │   Hono/Node.js  │  Data   │  base/Neon)     │
│   Edge CDN      │         │   Container     │         │   PostgreSQL    │
└─────────────────┘         └─────────────────┘         └─────────────────┘
     Global Edge              Containerized              Managed DB
```

---

## Prerequisites

### Required Accounts

1. **Vercel** - Frontend deployment
   - Sign up at https://vercel.com
   - Connect GitHub repository

2. **Railway** - Backend deployment (recommended)
   - Sign up at https://railway.app
   - Connect GitHub repository

3. **Database** (choose one)
   - Railway PostgreSQL (easiest, integrated with Railway)
   - Supabase - https://supabase.com
   - Neon - https://neon.tech
   - PlanetScale - https://planetscale.com

### Required API Keys

- OpenAI API Key - https://platform.openai.com
- Anthropic API Key - https://console.anthropic.com

---

## Phase 1: Database Setup

### Option 1: Railway PostgreSQL (Recommended for Railway backend)

1. Go to Railway project
2. Click "New Service" → "Database" → "Add PostgreSQL"
3. Railway will provide `DATABASE_URL` in environment variables
4. Note: Use `?sslmode=require` suffix for production

### Option 2: Supabase

1. Create new project at https://supabase.com
2. Go to Settings → Database
3. Copy connection string (URI format)
4. Add `?sslmode=require` to connection string
5. Save as `DATABASE_URL`

### Option 3: Neon

1. Create project at https://neon.tech
2. Copy connection string from dashboard
3. Add `?sslmode=require` for production
4. Save as `DATABASE_URL`

---

## Phase 2: Backend Deployment (Railway)

### Step 1: Prepare Backend Repository

Ensure `backend/` directory contains:

```
backend/
├── Dockerfile          # Created for you
├── railway.toml        # Created for you
├── railway.json        # Created for you
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
└── src/
    └── index.ts
```

### Step 2: Deploy to Railway

1. Go to Railway and click "New Project"
2. Select "Deploy from GitHub repo"
3. Select your repository
4. Railway will detect the backend automatically (via `railway.toml`)
5. Click "Deploy"

### Step 3: Configure Environment Variables

In Railway dashboard, add these variables:

| Variable | Value | Required |
|----------|-------|----------|
| `DATABASE_URL` | Your PostgreSQL connection string | Yes |
| `OPENAI_API_KEY` | Your OpenAI API key | Yes |
| `ANTHROPIC_API_KEY` | Your Anthropic API key | Yes |
| `NODE_ENV` | `production` | Yes |
| `PORT` | `3001` | Yes |

### Step 4: Verify Deployment

1. Railway will assign a domain like `https://your-backend.railway.app`
2. Test health check: `https://your-backend.railway.app/health`
3. Should return: `{"status":"healthy"}`
4. Note this domain for frontend configuration

---

## Phase 3: Frontend Deployment (Vercel)

### Step 1: Prepare Frontend Repository

Ensure `frontend/` directory contains:

```
frontend/
├── vercel.json        # Created for you
├── next.config.js
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
└── app/
```

### Step 2: Deploy to Vercel

1. Go to Vercel and click "Add New Project"
2. Import your GitHub repository
3. Root directory: `frontend/`
4. Framework preset: Next.js (auto-detected)
5. Click "Deploy"

### Step 3: Configure Environment Variables

In Vercel dashboard → Settings → Environment Variables:

| Variable | Value | Environment |
|----------|-------|-------------|
| `NEXT_PUBLIC_API_URL` | Your Railway backend URL | All |

**Example**: `https://your-backend.railway.app`

### Step 4: Update API Proxy (Optional)

Edit `frontend/vercel.json` to replace `your-backend-domain.vercel.app` with your actual Railway domain:

```json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://your-backend.railway.app/:path*"
    }
  ]
}
```

### Step 5: Redeploy

After updating environment variables, redeploy from Vercel dashboard.

---

## Phase 4: CORS Configuration

### Backend CORS Setup

Update your backend CORS configuration to allow production frontend:

```typescript
// In backend/src/index.ts
app.use('/*', cors({
  origin: [
    'http://localhost:3000',           // Development
    'https://your-frontend.vercel.app', // Production
  ],
  credentials: true,
}))
```

### Frontend API Configuration

In `frontend/app/lib/api.ts` or similar:

```typescript
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
```

---

## Phase 5: Domain Configuration (Optional)

### Custom Domain for Vercel

1. Go to Vercel project → Settings → Domains
2. Add your custom domain (e.g., `bitcoin-news.com`)
3. Configure DNS records as instructed by Vercel

### Custom Domain for Railway

1. Go to Railway project → Settings → Domains
2. Add your custom domain (e.g., `api.bitcoin-news.com`)
3. Configure DNS records as instructed by Railway

---

## Security Checklist

### Environment Variables Security

- [ ] Never commit `.env` files to Git
- [ ] Use GitHub Secrets for CI/CD
- [ ] Rotate API keys regularly
- [ ] Use different keys for dev/prod

### Application Security

- [ ] Enable HTTPS only (automatic on Vercel/Railway)
- [ ] Set secure CORS origins
- [ ] Enable rate limiting on API
- [ ] Implement request validation
- [ ] Use prepared SQL statements (Drizzle ORM)

### Database Security

- [ ] Enable SSL connections (`?sslmode=require`)
- [ ] Use strong database password
- [ ] Restrict database IP access
- [ ] Enable connection pooling
- [ ] Regular backups (Railway auto-backups)

---

## Monitoring & Logging

### Railway Monitoring

- View logs: Railway dashboard → Logs
- Metrics: Railway dashboard → Metrics
- Health checks: Automatic via `/health` endpoint

### Vercel Analytics

1. Install Vercel Analytics:

```bash
cd frontend
pnpm add @vercel/analytics
```

2. Add to `frontend/app/layout.tsx`:

```typescript
import { Analytics } from '@vercel/analytics/react'

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
```

---

## Troubleshooting

### Common Issues

**1. CORS Errors**

- Verify `NEXT_PUBLIC_API_URL` is correct
- Check backend CORS origins include frontend domain
- Ensure no trailing slashes in URLs

**2. Database Connection Issues**

- Verify `DATABASE_URL` includes `?sslmode=require`
- Check database allows external connections
- Test connection string locally first

**3. Build Failures**

- Clear build cache in Vercel/Railway
- Verify `package.json` scripts are correct
- Check for missing dependencies

**4. Environment Variables Not Working**

- Variables need redeploy to take effect
- Verify variable names match exactly
- Check for typos in variable values

---

## Cost Estimates (Monthly)

### Vercel (Hobby Plan - Free)
- 100GB bandwidth
- Unlimited deployments
- Preview URLs
- **Cost: $0**

### Railway (Free Tier)
- $5 free credit monthly
- 512MB RAM, 0.5 vCPU
- 1GB storage
- **Cost: $0 - $5** (depending on usage)

### Database
- Railway PostgreSQL: Included in backend
- Supabase: Free tier up to 500MB
- Neon: Free tier available
- **Cost: $0 - $10** (depending on provider)

### Total Estimated Cost: **$0 - $15/month**

---

## Rollback Procedure

### Vercel Rollback

1. Go to Deployments in Vercel dashboard
2. Find previous successful deployment
3. Click "Promote to Production"

### Railway Rollback

```bash
# Using Railway CLI
railway rollback

# Or rollback to previous deployment
railway rollback --previous
```

---

## Support Resources

- **Vercel Docs**: https://vercel.com/docs
- **Railway Docs**: https://docs.railway.app
- **Next.js Deployment**: https://nextjs.org/docs/deployment
- **Hono on Node**: https://hono.dev/docs/getting-started/nodejs

---

## Next Steps

1. Deploy backend to Railway
2. Configure database on Railway/Supabase/Neon
3. Deploy frontend to Vercel
4. Configure custom domains (optional)
5. Set up monitoring and alerts
6. Test all functionality
7. Celebrate successful deployment! 🎉

---

Last Updated: 2026-02-01
