<h1 align="center">Feedback Web App (`apps/www`)</h1>

<p align="center">
  Next.js 16 app for collecting, triaging, and reporting product feedback.
</p>
<br/>

## Features

- **Authenticated web UI** for submitting and browsing feedback
- **Accounts & opportunities** support (backed by Postgres + optional Snowflake)
- **Product areas & severity** tagging
- **Search, filters, and analytics** for understanding feedback trends
- **Slack integration hooks** (via workflows) for notifications and weekly digests

## Local Development

From the repo root:

```bash
pnpm install
pnpm dev
```

This will run the Next.js app at [http://localhost:3000](http://localhost:3000).

You can also run just the web app from `apps/www`:

```bash
pnpm dev --filter www
```

### Linting & Type Checking

```bash
pnpm lint
pnpm lint:fix
```

## Environment Variables

The web app relies on environment variables for:

- Authentication (e.g. Okta / OIDC config)
- Database connection (Postgres)
- Redis / KV store
- Optional: Snowflake / warehouse access
- Optional: AI provider API keys

Create an `.env` file for `apps/www` (or use your hosting provider’s secrets UI) and map the variables documented in:

- `apps/www/src/lib/env.server.ts`
- `apps/www/src/lib/env.client.ts`

All values should be specific to **your** infrastructure and not checked into version control.

## Seeding Demo Data

After setting up your database, you can populate it with realistic B2B analytics demo data:

```bash
# from the repo root
pnpm db:seed
```

This seeds users, accounts, feedback, and entries. If `OPENAI_API_KEY` and Upstash Vector credentials are configured, it also generates vector embeddings for semantic search across feature requests.

See the root `README.md` for details on what gets seeded.
