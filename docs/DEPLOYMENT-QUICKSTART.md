# Deployment Quick Start Guide

## 5-Minute Deployment Checklist

Use this guide for fast deployment to production.

---

## Prerequisites

- GitHub repository with Bitcoin News code
- Railway account (free)
- Vercel account (free)
- 10 minutes

---

## Step 1: Deploy Backend (3 minutes)

### 1.1 Create Railway Project

1. Go to https://railway.app
2. Click "New Project" → "Deploy from GitHub"
3. Select your repository
4. Click "Deploy Now"

### 1.2 Add Database

1. In Railway project, click "New Service"
2. Select "Database" → "PostgreSQL"
3. Railway will create and link database automatically

### 1.3 Configure Environment Variables

In Railway dashboard, add these variables:

```
DATABASE_URL = [auto-filled by Railway]
NODE_ENV = production
PORT = 3001
OPENAI_API_KEY = [your key]
ANTHROPIC_API_KEY = [your key]
```

### 1.4 Get Backend URL

Railway will provide a URL like:
```
https://bitcoin-news-backend.up.railway.app
```

Copy this URL - you'll need it for the frontend.

---

## Step 2: Deploy Frontend (2 minutes)

### 2.1 Create Vercel Project

1. Go to https://vercel.com
2. Click "Add New" → "Project"
3. Import your GitHub repository
4. Set root directory to: `frontend`
5. Click "Deploy"

### 2.2 Configure Environment Variables

In Vercel dashboard:

1. Go to Settings → Environment Variables
2. Add variable:
   ```
   NEXT_PUBLIC_API_URL = [your Railway backend URL]
   ```
3. Click "Save"
4. Redeploy (click "Deployments" → "Redeploy")

### 2.3 Get Frontend URL

Vercel will provide a URL like:
```
https://bitcoin-news-frontend.vercel.app
```

---

## Step 3: Verify Deployment (30 seconds)

### Test Backend

```bash
curl https://your-backend.railway.app/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2026-02-01T...",
  "database": "connected"
}
```

### Test Frontend

1. Open `https://your-frontend.vercel.app`
2. Verify page loads
3. Check browser console for errors
4. Test API calls

---

## Step 4: Update CORS (1 minute)

### Backend CORS Update

In Railway dashboard, add environment variable:

```
FRONTEND_URL = https://your-frontend.vercel.app
```

Then either:
1. Redeploy from Railway dashboard, or
2. Push a commit to trigger redeployment

---

## Troubleshooting

### Backend fails to start

- Check Railway logs (Logs tab)
- Verify `DATABASE_URL` is set
- Ensure all API keys are valid

### Frontend can't reach backend

- Verify `NEXT_PUBLIC_API_URL` is correct
- Check backend health endpoint
- Verify CORS includes frontend URL
- Check browser console for errors

### Database connection issues

- Ensure `DATABASE_URL` includes `?sslmode=require`
- Verify database is running in Railway
- Check database logs

---

## Production Checklist

Before going live:

- [ ] Backend health check returns 200
- [ ] Frontend loads without errors
- [ ] API calls work from frontend
- [ ] CORS properly configured
- [ ] Environment variables set
- [ ] Custom domain configured (optional)
- [ ] Monitoring enabled (optional)
- [ ] Error tracking setup (optional)

---

## Next Steps

After successful deployment:

1. Set up custom domains (optional)
2. Configure monitoring
3. Set up backups
4. Add analytics
5. Configure alerts

See full documentation:
- `DEPLOYMENT.md` - Complete deployment guide
- `docs/CORS-SETUP.md` - CORS configuration
- `docs/MONITORING.md` - Monitoring setup

---

## Support

- **Vercel Docs**: https://vercel.com/docs
- **Railway Docs**: https://docs.railway.app
- **Next.js Deployment**: https://nextjs.org/docs/deployment

---

Estimated total time: **5-10 minutes**
Estimated cost: **$0-15/month**

Last Updated: 2026-02-01
