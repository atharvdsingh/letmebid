import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site.config";
import { getLeaderboardRepository } from "@/lib/db";
import { formatUsd } from "@/lib/domain/pricing";
import { getUtcDateKey, hoursSinceDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About",
  description: `About ${siteConfig.brand.name}.`,
};

export default async function AboutPage() {
  const repo = getLeaderboardRepository();
  const [totalProducts, revenueCents, todayStats, visitors, topPage] =
    await Promise.all([
      repo.getTotalProducts(),
      repo.getTotalRevenueCents(),
      repo.getTodaySummaryStats(),
      repo.getVisitorStats(),
      repo.getRankingPage({ board: "all-time", page: 1, pageSize: 1 }),
    ]);

  const topEntry = topPage.entries[0] ?? null;
  const todayKey = getUtcDateKey();
  const hoursLive = hoursSinceDate(siteConfig.brand.launchDateIso);

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">About {siteConfig.brand.name}</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
        {siteConfig.brand.name} is a minimalist public product leaderboard where rank is determined solely by total spend. No ads, no upvotes, no review queue — claim #1 and stand above the rest.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Live stats</h2>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="inline-flex items-center gap-2 font-mono text-xl font-semibold tabular-nums">
            <span className="relative inline-flex size-2 shrink-0">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-live opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-live" />
            </span>
            {visitors.visitorsSinceLaunch.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">visitors</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="font-mono text-xl font-semibold tabular-nums">
            {formatUsd(revenueCents)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">total revenue</p>
        </div>

        <Link
          href="/"
          className="rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
        >
          <p className="font-mono text-xl font-semibold tabular-nums">
            {topEntry ? formatUsd(topEntry.boardAmountCents) : "—"}
          </p>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {topEntry ? `highest rank · ${topEntry.title}` : "highest rank (open)"}
          </p>
        </Link>

        <Link
          href="/"
          className="rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
        >
          <p className="font-mono text-xl font-semibold tabular-nums">
            {totalProducts.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">listed products</p>
        </Link>

        <Link
          href={`/daily/${todayKey}`}
          className="rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
        >
          <p className="font-mono text-xl font-semibold tabular-nums">
            {todayStats.productsAddedToday.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">active today (UTC)</p>
        </Link>

        <Link
          href={`/daily/${todayKey}`}
          className="rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
        >
          <p className="font-mono text-xl font-semibold tabular-nums">
            {formatUsd(todayStats.revenueTodayCents)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">revenue today</p>
        </Link>
      </div>

      <section className="mt-10 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-base font-semibold">Built by {siteConfig.creator.name}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Follow{" "}
          <a
            href={siteConfig.creator.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
          >
            {siteConfig.creator.handle}
          </a>{" "}
          or email{" "}
          <a
            href={`mailto:${siteConfig.creator.contactEmail}`}
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
          >
            {siteConfig.creator.contactEmail}
          </a>
          .
        </p>
        {hoursLive > 0 ? (
          <p className="mt-3 font-mono text-xs text-muted-foreground">
            Running {hoursLive.toLocaleString("en-US")} hours since configured launch date.
          </p>
        ) : null}
      </section>
    </article>
  );
}
