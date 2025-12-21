# GTM Feedback

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/vercel-saleseng/ai-cloud-feedback-demo&project-name=gtm-feedback&repository-name=gtm-feedback&integration-ids=oac_3sK3gnG06emjIEVL09jjntDD&skippable-integrations=1&products=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-kv%22%2C%22protocol%22%3A%22storage%22%7D%2C%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-vector%22%2C%22protocol%22%3A%22storage%22%7D%5D)

An AI-powered feedback collection, triaging, and reporting system built with Next.js, AI SDK, Workflow DevKit, and Slack integration. Hosted on the Vercel AI Cloud.

**_This is meant to serve as a reference architecture to be adapted to the needs of your specific organization._**

## Overview

A full-stack template for collecting, triaging, and reporting product feedback across web and Slack. The system uses AI agents to automatically match customer feedback to existing feature requests, create new requests when needed, and generate insights reports for product areas.

* **Multiple Entry Points** - Capture feedback via Slack reactions, form submissions, or web UI
* **AI-Powered Matching** - Uses semantic search with vector embeddings to match feedback to existing feature requests
* **Intelligent Triaging** - Three-tier confidence system: auto-add (≥0.9), human approval (0.8-0.9), or create new (<0.8)
* **Human-in-the-Loop** - Slack integration for approval workflows and notifications
* **Area Insights** - AI agent generates structured insights reports for product areas

## Architecture

```
Feedback Submission (Slack/UI)
     ↓
Extract & Summarize (Agent class)
     ↓
Semantic Search (Agent class + Vector Search)
     ↓
┌────────────┴────────────┐
│                         │
Match Found            No Match
(confidence)                │
     │                      │
┌────┴────┐                │
│         │                │
High    Medium             │
(≥0.9)  (0.8-0.9)          │
│         │                │
│    ┌────┴────┐           │
│    │        │           │
│  Approve  Decline       │
│    │        │           │
└────┴────┴───┴───────────┘
     │         │
     │         │
Add Feedback  Create New Request
to Request    (generateObject)
     │         │
     └────┬────┘
          │
     Send Confirmation DM
```

## Tech Stack

* **Framework**: Next.js 16 with App Router
* **Durable Execution**: Workflow DevKit
* **AI**: Vercel AI SDK with AI Gateway
* **Human-in-the-Loop**: Slack Bolt + Vercel Slack Bolt adapter
* **Vector Search**: Upstash Vector with OpenAI embeddings
* **Database**: PostgreSQL with Drizzle ORM
* **Caching**: Redis/Upstash KV
* **UI**: shadcn/ui, Tailwind CSS v4, Radix UI
* **Authentication**: NextAuth v5 with Google OAuth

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
- **Slack workspace & app** (for the Slack integration)
- **OpenAI (or compatible) API key** for embedding features
- **Google OAuth** for authentication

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

## Key Features

### Workflow Durable Execution with `use workflow`

This project uses Workflow DevKit to orchestrate background tasks for processing feedback, matching requests, and generating insights.

### AI-Powered Semantic Matching

Feedback is automatically matched to existing feature requests using:
- **Vector embeddings** for fast similarity search (Upstash Vector)
- **AI agent refinement** for accurate matching with confidence scores
- **Three-tier system**: auto-add (≥0.9), approval (0.8-0.9), or create new (<0.8)

### AI SDK Agent Classes

Multiple specialized agents handle different tasks:
- **Semantic Search Agent** - Matches feedback to feature requests
- **Request Creator Agent** - Generates titles, descriptions, and assigns product areas
- **Thread Summarization Agent** - Extracts pain points from Slack conversations
- **Area Insights Agent** - Analyzes product areas and generates structured reports

### Human-in-the-Loop Workflow

Generated feature request proposals and medium-confidence matches are sent to Slack with approve/reject buttons, ensuring human oversight before creating new requests or matching feedback.

### Vector Search Integration

Uses OpenAI embeddings stored in Upstash Vector for fast semantic search across thousands of feature requests, enabling accurate matching even with varied wording.

### Extensible Architecture

* Add new AI agents by creating new `ToolLoopAgent` instances in `packages/ai/src/agents/`
* Adjust prompts and agent instructions in agent definitions
* Add new tools for agents in `packages/ai/src/tools/`
* Create new workflows in `apps/www/src/workflows/`
* Customize Slack message formatting in `apps/slack-app/server/lib/slack/`

## Project Structure

```
gtm-feedback/
├── apps/
│   ├── www/                    # Next.js web application
│   │   ├── src/
│   │   │   ├── app/            # Next.js app router pages
│   │   │   ├── components/     # React components
│   │   │   ├── workflows/     # Workflow DevKit workflows
│   │   │   └── lib/            # Shared utilities, queries, actions
│   │   └── scripts/            # Seed scripts
│   └── slack-app/              # Slack Bolt application
│       └── server/
│           ├── api/            # API routes
│           ├── listeners/      # Slack event/action listeners
│           └── lib/            # Slack utilities, AI integration
├── packages/
│   ├── ai/                     # Shared AI package
│   │   └── src/
│   │       ├── agents/         # AI SDK agents
│   │       ├── tools/          # Agent tools
│   │       └── embeddings/     # Vector embedding utilities
│   ├── database/               # Drizzle ORM schema
│   └── redis/                  # Redis/Upstash helpers
└── README.md
```

## Contributing

See `CONTRIBUTING.md` for contribution guidelines and local development workflow.


