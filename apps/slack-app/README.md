# Slack Feedback App (`apps/slack-app`)

This directory contains the Slack app used to capture and unfurl feedback from Slack.

It is built with **Bolt for JavaScript (TypeScript)** and the **Nitro** server framework.

## What This App Does

- Provides a Slack slash command and/or shortcuts for submitting feedback
- Sends payloads to the web app for storage and display
- Unfurls feedback URLs shared in Slack (rich previews)
- Posts weekly digests and notifications
- Supports AI-powered assistant interactions

## Getting Started

From the repo root (recommended):

```bash
pnpm install
pnpm dev
```

This will start the Nitro server for the Slack app, alongside the web app.

To work only on the Slack app:

```bash
pnpm dev --filter slack-app
```

## Create a Slack App

1. Go to `https://api.slack.com/apps` and create a new app "from an app manifest".
2. Choose your development workspace.
3. Copy the contents of `apps/slack-app/manifest.json` into the manifest editor (JSON tab).
4. Review and create the app.
5. Install the app to your workspace and note:
   - **Bot User OAuth Token** → `SLACK_BOT_TOKEN`
   - **Signing Secret** → `SLACK_SIGNING_SECRET`

## Environment Setup

Create a `.env` file for the Slack app (or use your hosting provider’s secrets UI) and set:

- `SLACK_SIGNING_SECRET` – from your Slack app settings
- `SLACK_BOT_TOKEN` – bot token (starts with `xoxb-…`)
- Any additional environment variables referenced in:
  - `apps/slack-app/server/lib/constants.ts`
  - `apps/slack-app/nitro.config.ts`

For local development using a tunneling service (e.g. ngrok), configure the public URL in `manifest.json` and in any Nitro or Slack settings files that reference it. You can find more setup steps [here](https://vercel.com/templates/ai/slack-agent-template).

## Project Structure

- `manifest.json` – Slack app manifest
- `server/app.ts` – Nitro entrypoint
- `server/api/slack/events.post.ts` – Slack Events API handler
- `server/listeners` – Bolt listeners grouped by feature (shortcuts, commands, events, etc.)

- **Add new commands**: Create a handler in `server/listeners/commands/` and register it in `index.ts`
- **Add new shortcuts**: Create a handler in `server/listeners/shortcuts/` and register it
- **Modify AI behavior**: Edit `server/lib/ai/respond-to-message.ts` and add tools in `server/lib/ai/tools/`
- **Update manifest**: Edit `manifest.json` to add new scopes, events, or commands
