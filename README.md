# Outbid-Style Pay-to-Rank Leaderboard

A modular, Vercel-ready Next.js App Router clone of a pay-to-rank public leaderboard.

## Key Features

- **Config-driven branding & rules (`src/config/site.config.ts`)**: Change site name, domain, creator details, legal pages, pricing rules (`$10` min, `+$5` #1 step, `+$1` increments), categories, and feature toggles in one file.
- **Modular database layer (`src/lib/db/`)**: Starts with `MockLeaderboardRepository` (zero demo listings — completely blank board out of the box). Swap to PostgreSQL / Drizzle / Prisma / Supabase by implementing `LeaderboardRepository` in `src/lib/db/` and switching `DATABASE_PROVIDER`.
- **Modular payment layer (`src/lib/payments/`)**: Defaults to `MockPaymentProvider` with a realistic `/checkout/mock` confirmation & cancel flow. Includes `DodoPaymentProvider` and `StripePaymentProvider` adapter scaffolds ready to wire with API keys and webhooks.
- **Full leaderboard feature set**:
  - **All-time**, **Today (UTC)**, and **Daily UTC Archive** boards (`/`, `/today`, `/daily`, `/daily/[date]`)
  - **30 Categories** (`/categories`, `/category/[slug]`, `/category/[slug]/today`)
  - **URL & `@handle` normalization** (strips tracking query params, keys App Store/Play Store/GitHub paths distinctly, blocks chat invite domains)
  - **Auto metadata & icon resolution** on listing submission (with optional manual title/tagline override)
  - **Live click tracking**, **Search modal (`Ctrl+K`)**, **Product detail pages (`/product/[slug]`)**, **Light/Dark theme**

## Local Development

```bash
pnpm install
pnpm dev
```

## Deploy to Vercel

Push to GitHub and import into Vercel. Because `DATABASE_PROVIDER=mock` uses in-memory storage, serverless cold starts reset state; implement a persistent adapter in `src/lib/db/` before production launch.
