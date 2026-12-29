import type { Metadata } from "next";
import Link from "next/link";
import { getLeaderboardRepository } from "@/lib/db";
import { formatUsd } from "@/lib/domain/pricing";
import { getUtcDateKey } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Daily archive",
  description: "UTC calendar-day leaderboard snapshots.",
};

export default async function DailyArchivePage() {
  const repo = getLeaderboardRepository();
  const days = await repo.getDailyArchive();
  const todayKey = getUtcDateKey();

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Daily boards</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Each UTC calendar day runs from midnight to midnight. Today stays live; past days freeze as an archive.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {days.map((day) => {
          const isToday = day.dateKey === todayKey;
          return (
            <Link
              key={day.dateKey}
              href={`/daily/${day.dateKey}`}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold">{day.dateKey}</span>
                  {isToday ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-live/15 px-2 py-0.5 text-[11px] font-medium text-live">
                      <span className="size-1.5 rounded-full bg-live" />
                      Live UTC
                    </span>
                  ) : (
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">
                      Frozen
                    </span>
                  )}
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {formatUsd(day.totalRevenueCents)}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {day.listingCount} {day.listingCount === 1 ? "listing" : "listings"} · {day.bidCount}{" "}
                  {day.bidCount === 1 ? "bid" : "bids"}
                </span>
                {day.topListing ? (
                  <span className="truncate font-medium text-foreground">
                    #1 {day.topListing.title}
                  </span>
                ) : (
                  <span>No claims yet</span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
