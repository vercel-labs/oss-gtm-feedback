# GTM Feedback

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/vercel-saleseng/ai-cloud-feedback-demo&project-name=gtm-feedback&repository-name=gtm-feedback&integration-ids=oac_3sK3gnG06emjIEVL09jjntDD&skippable-integrations=1&products=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-kv%22%2C%22protocol%22%3A%22storage%22%7D%2C%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-vector%22%2C%22protocol%22%3A%22storage%22%7D%5D)

This repository contains a full-stack template for collecting, triaging, and reporting product feedback across web and Slack.

It is designed to be reusable and self-hostable — you can adapt it for your own team, branding, and infrastructure.

## Apps & Packages

- **apps/www** – Next.js 16 app for feedback collection, reporting, and admin views
- **apps/slack-app** – Slack app (Bolt + Nitro) for capturing and managing feedback directly from Slack
- **packages/ai** – Shared AI helpers (agents, tools, embeddings)
- **packages/database** – Drizzle ORM schema and database utilities
- **packages/redis** – Redis/Upstash client helpers

## Getting Started

From the repo root:

```bash
pnpm install
pnpm dev
```

This will start:
- the Next.js app at `http://localhost:3000`
- the Slack app dev server (via Turbo pipeline, if configured)

See `apps/www/README.md` and `apps/slack-app/README.md` for app-specific setup and environment variables.

## What You Need to Provide

This template expects you to bring your own:

- **Postgres database** (e.g. Neon, Supabase, RDS)
- **Redis / key-value store** (e.g. Upstash)
- **Snowflake or analytics warehouse** (optional, but supported)
- **Slack workspace & app** (for the Slack integration)
- **OpenAI (or compatible) API key** for embedding features
- **OIDC provider** (e.g. Okta) for authentication

All sensitive values are configured via environment variables; none are committed to the repo.

## Environment Setup

Create `.env` files for each package that needs database or service access:

**`packages/database/.env`** (required for migrations and seeding):
```
DATABASE_URL=postgres://user:password@host:5432/database
```

**`apps/www/.env`** (required for the web app):
```
DATABASE_URL=postgres://user:password@host:5432/database
OPENAI_API_KEY=sk-...
UPSTASH_VECTOR_REST_URL=https://...
UPSTASH_VECTOR_REST_TOKEN=...
# See apps/www/src/lib/env.server.ts for all required variables
```

## Seeding Demo Data

The template includes realistic B2B analytics demo data you can seed into a fresh database:

```bash
# run database migrations first (requires packages/database/.env)
pnpm db:push

# seed demo data and generate embeddings (requires apps/www/.env)
pnpm db:seed
```

The seed script will:
1. Insert demo data (users, accounts, feedback, entries)
2. Automatically generate vector embeddings for feature requests if `OPENAI_API_KEY` and Upstash Vector credentials are set

The seed data includes:
- 5 internal users (including a system user)
- 8 product areas for a B2B analytics SaaS
- 10 customer accounts with varied ARR and segments
- ~30 opportunities across those accounts
- 15 feature requests spanning different product areas
- ~75 customer feedback entries linked to requests and accounts

## Contributing

See `CONTRIBUTING.md` for contribution guidelines and local development workflow.
