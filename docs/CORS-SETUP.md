# CORS Configuration Guide

## Overview

CORS (Cross-Origin Resource Sharing) must be properly configured for the frontend and backend to communicate securely in production.

---

## Backend CORS Configuration

### Update `backend/src/index.ts`

Replace the existing CORS configuration with production-ready settings:

```typescript
// Middleware
app.use('*', logger());
app.use('*', cors({
  // Allow specific origins only
  origin: (origin) => {
    const allowedOrigins = [
      'http://localhost:3000',           // Development
      'https://localhost:3000',          // Development (HTTPS)
      process.env.FRONTEND_URL || '',    // Production from env
    ].filter(Boolean);

    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return true;

    return allowedOrigins.includes(origin);
  },
  credentials: true,                     // Allow cookies
  maxAge: 86400,                         // Cache preflight for 24 hours
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}));
```

---

## Environment Variables

### Backend (Railway)

Add `FRONTEND_URL` to Railway environment variables:

```
FRONTEND_URL=https://your-frontend.vercel.app
```

### Frontend (Vercel)

Add `NEXT_PUBLIC_API_URL` to Vercel environment variables:

```
NEXT_PUBLIC_API_URL=https://your-backend.railway.app
```

---

## Testing CORS Locally

1. Start backend: `cd backend && pnpm dev`
2. Start frontend: `cd frontend && pnpm dev`
3. Open browser console on `http://localhost:3000`
4. Make API call - should work without CORS errors

---

## Testing CORS in Production

1. Deploy both frontend and backend
2. Open production URL in browser
3. Check browser console for CORS errors
4. Use browser DevTools Network tab to verify requests

---

## Common CORS Issues

### Issue: "No 'Access-Control-Allow-Origin' header"

**Solution**: Verify CORS is enabled on backend with correct origins.

### Issue: "Credentials flag is true but Access-Control-Allow-Origin is '*'"

**Solution**: Specify exact origins instead of wildcard when using credentials.

### Issue: Preflight request fails

**Solution**: Ensure `OPTIONS` method is allowed in CORS config.

---

## Security Best Practices

1. **Never use wildcard origin** (`*`) with credentials
2. **Specify exact origins** instead of patterns
3. **Use environment variables** for production URLs
4. **Regularly audit** allowed origins
5. **Consider using a proxy** (like Vercel rewrites) for added security

---

## Vercel API Proxy (Optional)

Instead of direct CORS, you can proxy API requests through Vercel:

### `frontend/vercel.json`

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

### Frontend API Calls

```typescript
// Use relative path for proxied requests
fetch('/api/news')
  .then(res => res.json())
  .then(data => console.log(data));
```

This approach eliminates CORS issues entirely as requests come from the same origin.
