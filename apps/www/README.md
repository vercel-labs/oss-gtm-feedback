# Feedback Web App (`apps/www`)

Next.js 16 app for collecting, triaging, and reporting product feedback.

## Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/vercel-saleseng/ai-cloud-feedback-demo&root-directory=apps/www&project-name=gtm-feedback&repository-name=gtm-feedback&integration-ids=oac_3sK3gnG06emjIEVL09jjntDD&skippable-integrations=1&products=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-kv%22%2C%22protocol%22%3A%22storage%22%7D%2C%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-vector%22%2C%22protocol%22%3A%22storage%22%7D%5D&env=SLACK_APP_VERIFICATION,SLACK_BOT_TOKEN,SLACK_DIGEST_CHANNEL_ID,SLACK_GTM_FEEDBACK_CHANNEL_ID&envDescription=Optional%3A%20Slack%20integration%20credentials%20for%20notifications%20and%20weekly%20digests&envLink=https://api.slack.com/apps)

This will provision Neon Postgres, Upstash KV, and Upstash Vector automatically.

## Features

- **Authenticated web UI** for submitting and browsing feedback
- **Accounts & opportunities** support (backed by Postgres)
- **Product areas & severity** tagging
- **Search, filters, and analytics** for understanding feedback trends
- **Slack integration hooks** (via workflows) for notifications and weekly digests

## What You Need

This app expects you to bring your own:

- **Postgres database** (e.g. Neon, Supabase, RDS) – or use the one-click deploy above
- **Redis / key-value store** (e.g. Upstash) – or use the one-click deploy above
- **OpenAI (or compatible) API key** for embedding features
- **Google OAuth** for authentication; required to make mutations.

All sensitive values are configured via environment variables; none are committed to the repo.

## Local Development

From the repo root:

```bash
pnpm install
pnpm dev
```

This will run the Next.js app at [http://localhost:3000](http://localhost:3000).

You can also run just the web app:

```bash
pnpm dev --filter www
```

### Environment Setup

Copy the example and fill in your values:

```bash
cp .env.example .env
cp ../../packages/database/.env.example ../../packages/database/.env
```

See `.env.example` for all available variables.

### Seeding Demo Data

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

### AI SDK DevTools

To debug AI model calls locally, you can enable the [AI SDK DevTools](https://v6.ai-sdk.dev/docs/ai-sdk-core/devtools#how-it-works):

```bash
npx @ai-sdk/devtools
```

This will launch a local DevTools server you can use to inspect, replay, and visualize language model calls made in development mode.

### Linting & Type Checking

```bash
pnpm lint
pnpm lint:fix
```
