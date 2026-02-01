# Database Quick Reference

Quick reference for common database operations.

## Quick Start (First Time Setup)

```bash
# 1. Start PostgreSQL with Docker
npm run db:up

# 2. Run migrations
npm run db:migrate

# 3. (Optional) Seed sample data
tsx src/db/seed.ts

# 4. Start the application
npm run dev
```

## Common Commands

| Command | Description |
|---------|-------------|
| `npm run db:up` | Start PostgreSQL container |
| `npm run db:down` | Stop PostgreSQL container |
| `npm run db:reset` | Reset database (removes all data) |
| `npm run db:generate` | Generate migration from schema changes |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:push` | Push schema changes directly (dev only) |
| `npm run db:studio` | Open Drizzle Studio (DB UI) |
| `tsx src/db/seed.ts` | Seed sample data |

## Docker Commands

```bash
# View logs
docker-compose logs -f postgres

# Connect to database
docker-compose exec postgres psql -U bitcoin_news -d bitcoin_news

# Stop and remove data
docker-compose down -v

# Restart database
docker-compose restart postgres
```

## psql Commands

```bash
# Connect directly
psql postgresql://bitcoin_news:bitcoin_news_password@localhost:5432/bitcoin_news

# View tables
\dt

# View table structure
\d news

# Run query
SELECT * FROM news LIMIT 10;

# Exit
\q
```

## Schema Changes Workflow

1. Modify `src/db/schema.ts`
2. Generate migration: `npm run db:generate`
3. Review migration in `drizzle/` folder
4. Apply migration: `npm run db:migrate`

## Environment Variables

```env
# Required
DATABASE_URL=postgresql://bitcoin_news:bitcoin_news_password@localhost:5432/bitcoin_news
OPENAI_API_KEY=sk-...

# Optional (has defaults)
PORT=3001
NODE_ENV=development
```
