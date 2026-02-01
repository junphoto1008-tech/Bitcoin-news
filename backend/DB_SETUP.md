# Database Setup Guide

This guide covers setting up the PostgreSQL database for the Bitcoin News backend project.

## Table of Contents

1. [Quick Start (Docker)](#quick-start-docker)
2. [Manual PostgreSQL Setup](#manual-postgresql-setup)
3. [Running Migrations](#running-migrations)
4. [Drizzle Studio (Optional)](#drizzle-studio-optional)
5. [Seeding Data (Optional)](#seeding-data-optional)
6. [Troubleshooting](#troubleshooting)

---

## Quick Start (Docker)

### Prerequisites

- Docker Desktop installed and running
- Node.js 20+ installed

### Steps

1. **Start PostgreSQL Container:**
   ```bash
   docker-compose up -d
   ```

   This will start PostgreSQL 16 on port 5432 with:
   - Database: `bitcoin_news`
   - User: `bitcoin_news`
   - Password: `bitcoin_news_password`

2. **Verify Database is Running:**
   ```bash
   docker-compose ps
   docker-compose logs postgres
   ```

3. **Run Migrations:**
   ```bash
   npm run db:generate
   npm run db:migrate
   ```

4. **Start the Application:**
   ```bash
   npm run dev
   ```

5. **Stop Database:**
   ```bash
   docker-compose down
   ```

**Note:** Database data persists in a Docker volume named `postgres_data`. To completely remove data:
```bash
docker-compose down -v
```

---

## Manual PostgreSQL Setup

### Option 1: Homebrew (macOS)

1. **Install PostgreSQL:**
   ```bash
   brew install postgresql@16
   brew services start postgresql@16
   ```

2. **Create Database:**
   ```bash
   psql postgres
   ```

   Inside psql:
   ```sql
   CREATE DATABASE bitcoin_news;
   CREATE USER bitcoin_news WITH PASSWORD 'bitcoin_news_password';
   GRANT ALL PRIVILEGES ON DATABASE bitcoin_news TO bitcoin_news;
   \q
   ```

3. **Update .env File:**
   ```env
   DATABASE_URL=postgresql://bitcoin_news:bitcoin_news_password@localhost:5432/bitcoin_news
   ```

### Option 2: Native Installation (Linux)

```bash
sudo apt update
sudo apt install postgresql-16 postgresql-contrib-16
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

Then follow the database creation steps above.

### Option 3: Cloud Database (Neon, Supabase, AWS RDS)

1. Create a PostgreSQL database on your preferred cloud provider
2. Get the connection string
3. Update `.env` file:
   ```env
   DATABASE_URL=postgresql://user:password@host:port/database
   ```

---

## Running Migrations

### Generate New Migration

After modifying `src/db/schema.ts`, generate a new migration:

```bash
npm run db:generate
```

This creates a new migration file in the `drizzle/` folder.

### Apply Migrations

```bash
npm run db:migrate
```

This applies all pending migrations to the database.

### Migration Commands Reference

```bash
# Generate migration from schema changes
npm run db:generate

# Apply migrations
npm run db:migrate

# Open Drizzle Studio (database UI)
npm run db:studio
```

---

## Drizzle Studio (Optional)

Drizzle Studio provides a web-based UI to view and edit your database.

1. **Start Studio:**
   ```bash
   npm run db:studio
   ```

2. **Open in Browser:**
   Navigate to `http://localhost:4983`

3. **Features:**
   - View table data
   - Edit records
   - Run SQL queries
   - View table relationships

---

## Seeding Data (Optional)

To populate the database with initial test data, create a seed script:

1. **Create Seed Script** (`src/db/seed.ts`):

   ```typescript
   import { db } from './client.js';
   import { news } from './schema.js';

   async function seed() {
     console.log('Seeding database...');

     await db.insert(news).values([
       {
         title: 'Bitcoin reaches new all-time high',
         content: 'Bitcoin has surpassed its previous all-time high...',
         source: 'coinDesk',
         category: 'MARKET_UPDATE',
         impactDirection: 'bullish',
         impactStrength: 'high',
         relatedCoins: ['BTC'],
       },
       // Add more records...
     ]);

     console.log('Seed complete!');
     process.exit(0);
   }

   seed().catch(console.error);
   ```

2. **Run Seed Script:**
   ```bash
   tsx src/db/seed.ts
   ```

---

## Troubleshooting

### Connection Refused

**Error:** `Connection refused at localhost:5432`

**Solutions:**
- Verify PostgreSQL is running: `docker-compose ps` or `brew services list`
- Check if port 5432 is available: `lsof -i :5432`
- Verify DATABASE_URL in `.env` matches database credentials

### Migration Already Applied

**Error:** `Migration already applied`

**Solution:**
This is normal. Migrations are idempotent and safe to re-run.

### Permission Denied

**Error:** `Permission denied for table news`

**Solutions:**
1. Grant privileges to your database user:
   ```sql
   GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO bitcoin_news;
   GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO bitcoin_news;
   ```

2. Or use a superuser role for development (not recommended for production)

### Docker Container Exits Immediately

**Error:** Container exits with status 1

**Solutions:**
1. Check logs: `docker-compose logs postgres`
2. Remove existing volume and restart:
   ```bash
   docker-compose down -v
   docker-compose up -d
   ```

### Port Already in Use

**Error:** `Port 5432 already in use`

**Solutions:**
1. Stop existing PostgreSQL: `brew services stop postgresql` or `docker-compose down`
2. Or change the port in `docker-compose.yml`:
   ```yaml
   ports:
     - "5433:5432"
   ```
   Then update DATABASE_URL to use port 5433

### Drizzle Kit Commands Fail

**Error:** `Cannot read properties of undefined`

**Solutions:**
1. Ensure DATABASE_URL is set in `.env`
2. Verify database is accessible:
   ```bash
   psql $DATABASE_URL -c "SELECT 1"
   ```
3. Check `drizzle.config.ts` has correct schema path

---

## Environment Variables

Required environment variables (see `.env.example`):

```env
# Database (Required)
DATABASE_URL=postgresql://user:password@localhost:5432/bitcoin_news

# API Keys (Required for core functionality)
OPENAI_API_KEY=sk-your-openai-api-key
ANTHROPIC_API_KEY=sk-ant-your-anthropic-api-key

# Server (Optional - has defaults)
PORT=3001
NODE_ENV=development
```

---

## Production Considerations

1. **Connection Pooling:**
   - The default connection pool in `src/db/client.ts` is configured for development
   - For production, consider using PgBouncer or a connection pooler like Neon's

2. **Environment Variables:**
   - Never commit `.env` files
   - Use secrets management (AWS Secrets Manager, Vault, etc.)
   - Use different databases for development, staging, and production

3. **Backups:**
   - Set up automated backups for production databases
   - Test backup restoration regularly

4. **SSL:**
   - Use `?sslmode=require` in DATABASE_URL for cloud databases
   - Example: `postgresql://user:pass@host:5432/db?sslmode=require`

---

## Database Schema Overview

The current schema includes one table:

### `news` Table

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| title | TEXT | News headline |
| content | TEXT | Full article content |
| summary | TEXT | AI-generated summary |
| source | TEXT | Source website |
| original_url | TEXT (unique) | Original article URL |
| published_at | TIMESTAMPTZ | Publication timestamp |
| collected_at | TIMESTAMPTZ | Collection timestamp |
| posted_at | TIMESTAMPTZ | Telegram posting timestamp |
| created_at | TIMESTAMPTZ | Record creation time |
| category | TEXT | News category enum |
| impact_direction | TEXT | bull/bear/neutral |
| impact_strength | TEXT | high/medium/low |
| impact_reasoning | TEXT | AI analysis |
| related_coins | TEXT[] | Related coin symbols |

**Indexes:**
- `idx_news_published_at` on `published_at`
- `idx_news_category` on `category`
- `idx_news_collected_at` on `collected_at`

---

## Additional Resources

- [Drizzle ORM Documentation](https://orm.drizzle.team/)
- [Drizzle Kit Documentation](https://orm.drizzle.team/docs/kit-overview)
- [PostgreSQL 16 Documentation](https://www.postgresql.org/docs/16/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
