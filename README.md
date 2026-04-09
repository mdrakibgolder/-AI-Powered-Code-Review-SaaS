# ReviewOrbit - AI-Powered Code Review SaaS

A GitHub-integrated SaaS platform that automatically reviews pull requests using LLMs and posts inline findings directly to PRs.

## Highlights

- Next.js 14 App Router + TypeScript
- Multi-tenant architecture with Prisma + PostgreSQL
- GitHub OAuth (NextAuth) + GitHub webhook ingestion
- Async PR analysis with BullMQ + Redis workers
- LLM findings pipeline (OpenAI or Anthropic)
- Inline PR comments via GitHub Review API
- Stripe billing for free/pro tiers
- Live dashboard updates through Server-Sent Events

## Quick start

1. Install dependencies:
   - npm install
2. Start local data services:
   - docker compose up -d postgres redis
3. Configure environment:
   - copy .env.example .env
4. Generate Prisma client + migrate:
   - npx prisma generate
   - npx prisma migrate dev --name init
5. Seed demo workspace:
   - npm run seed
6. Run app + worker in separate terminals:
   - npm run dev
   - npm run worker

Open http://localhost:3000 and visit /dashboard.

## Full Docker run

Run the complete stack (Postgres + Redis + Next.js app + worker) in containers:

1. Create env file:
   - copy .env.example .env
2. Build and start everything:
   - npm run docker:up
3. Open app:
   - http://localhost:3000
4. Stop stack:
   - npm run docker:down

Useful Docker command:

- npm run docker:logs

Notes:

- docker-compose sets container-safe values for DATABASE_URL and REDIS_URL automatically.
- Keep your integration secrets in .env. Services read them via env_file.
- The app runs Prisma db push on startup to initialize schema.
- The worker starts only the queue processor and assumes schema is ready.

## Environment variables

See .env.example for all required variables.

Required integration groups:

- GitHub OAuth: GITHUB_ID, GITHUB_SECRET
- GitHub App webhook security: GITHUB_WEBHOOK_SECRET
- LLM provider: OPENAI_API_KEY and/or ANTHROPIC_API_KEY
- Queue: REDIS_URL
- Database: DATABASE_URL
- Auth: NEXTAUTH_URL, NEXTAUTH_SECRET
- Billing: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_PRO_MONTHLY

## Core flow

1. User connects repo/install via GitHub app.
2. GitHub sends `pull_request.opened` webhook.
3. Webhook verifies signature and queues review job.
4. Worker fetches diff, runs LLM analysis, stores findings.
5. Worker posts inline PR comments via GitHub Review API.
6. Dashboard receives live status updates via SSE.

## Main paths

- app/api/webhooks/github/route.ts: GitHub webhook ingestion and queue enqueue
- lib/jobs/process-review.ts: end-to-end review pipeline
- app/api/events/route.ts: real-time event stream
- app/(app)/dashboard/page.tsx: live dashboard UI
- prisma/schema.prisma: multi-tenant data model

## Production notes

- Move queue workers to a dedicated process/container.
- Rotate and encrypt integration tokens.
- Replace simple tenant cookie approach with strict per-request auth and workspace membership checks.
- Add idempotency handling for webhook re-deliveries.
- Add review chunking and file-level batching for large PRs.
- Add tests for webhook verification, job retries, and billing limits.
