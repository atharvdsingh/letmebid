"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Fragment, useState } from "react";
import { getCategoryBySlug, siteConfig } from "@/config/site.config";
import { formatUsd } from "@/lib/domain/pricing";
import type { BoardKind, RankingPageResult } from "@/lib/domain/types";
import { cn, daysSinceDate, formatRelativeTime } from "@/lib/utils";
import { ClaimForm } from "./claim-form";
import { RankingRow } from "./ranking-row";

export function LeaderboardBoard({
  initialData,
  board,
  selectedCategorySlug = null,
  dateKey = null,
}: {
  initialData: RankingPageResult;
  board: BoardKind;
  selectedCategorySlug?: string | null;
  dateKey?: string | null;
}) {
  const searchParams = useSearchParams();
  const claimedSlug = searchParams.get("claimed");
  const claimedRank = searchParams.get("rank");
  const checkoutCancelled = searchParams.get("checkout") === "cancelled";

  const [prefillAmountDollars, setPrefillAmountDollars] = useState<number | null>(null);
  const [prefillRequestId, setPrefillRequestId] = useState(0);
  const [focusRequestId, setFocusRequestId] = useState(0);

  const pageNumber = Number(searchParams.get("page") || initialData.pageNumber || 1);

  const { data = initialData } = useQuery<RankingPageResult>({
    queryKey: ["ranking", board, selectedCategorySlug ?? "all", dateKey ?? "none", pageNumber],
    queryFn: async () => {
      const params = new URLSearchParams({
        board,
        page: String(pageNumber),
      });
      if (selectedCategorySlug) params.set("category", selectedCategorySlug);
      if (dateKey) params.set("date", dateKey);
      const res = await fetch(`/api/ranking?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch ranking");
      return res.json();
    },
    initialData,
    refetchInterval: siteConfig.board.statsRefetchIntervalMs,
  });

  const { data: revenueData } = useQuery<{ revenueCents: number }>({
    queryKey: ["revenue"],
    queryFn: async () => {
      const res = await fetch("/api/revenue?sum=paged");
      if (!res.ok) throw new Error("Failed to load revenue");
      return res.json();
    },
    refetchInterval: siteConfig.board.statsRefetchIntervalMs,
  });

  const { data: productStats } = useQuery<{ totalProducts: number }>({
    queryKey: ["product-stats"],
    queryFn: async () => {
      const res = await fetch("/api/product-stats");
      if (!res.ok) throw new Error("Failed to load product stats");
      return res.json();
    },
    refetchInterval: siteConfig.board.statsRefetchIntervalMs,
  });

  const { data: visitorStats } = useQuery<{ visitorsSinceLaunch: number }>({
    queryKey: ["visitors"],
    queryFn: async () => {
      const res = await fetch("/api/visitors");
      if (!res.ok) throw new Error("Failed to load visitors");
      return res.json();
    },
    staleTime: 180_000,
  });

  const activeCategory = getCategoryBySlug(selectedCategorySlug);
  const allTimeHref = activeCategory ? `/category/${activeCategory.slug}` : "/";
  const todayHref = activeCategory ? `/category/${activeCategory.slug}/today` : "/today";

  const totalPages = Math.max(1, Math.ceil(data.totalCount / data.pageSize));
  const launchDays = daysSinceDate(siteConfig.brand.launchDateIso);

  function handleClaimRank(dollars: number) {
    setPrefillAmountDollars(dollars);
    setPrefillRequestId((n) => n + 1);
    document.getElementById("claim-box")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function getPageHref(p: number): string {
    const base =
      board === "daily" && dateKey
        ? `/daily/${dateKey}`
        : board === "today"
          ? todayHref
          : allTimeHref;
    return p <= 1 ? base : `${base}?page=${p}`;
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Hero Banner */}
      <div className="mx-auto mb-6 max-w-2xl text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {activeCategory
            ? activeCategory.name
            : board === "daily" && dateKey
              ? `Daily leaderboard · ${dateKey}`
              : siteConfig.brand.name}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          {activeCategory
            ? `Public pay-to-rank leaderboard for ${activeCategory.name}.`
            : siteConfig.brand.description}
        </p>

        {board !== "daily" ? (
          <div
            role="tablist"
            aria-label="Ranking board"
            className="mx-auto mt-5 inline-flex items-center rounded-xl border border-border bg-secondary p-1"
          >
            <Link
              role="tab"
              aria-selected={board === "all-time"}
              href={allTimeHref}
              className={cn(
                "rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm",
                board === "all-time"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              All-time
            </Link>
            <Link
              role="tab"
              aria-selected={board === "today"}
              href={todayHref}
              className={cn(
                "rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm",
                board === "today"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Today
            </Link>
          </div>
        ) : null}
      </div>

      {/* Post-checkout celebration or cancellation alert */}
      {claimedSlug ? (
        <div className="mx-auto mb-5 flex max-w-2xl items-center justify-between gap-3 rounded-2xl border border-live/40 bg-live/10 px-4 py-3 text-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="size-4 shrink-0 text-live" />
            <span>
              Rank claimed!{" "}
              <Link
                href={`/product/${encodeURIComponent(claimedSlug)}`}
                className="font-semibold underline underline-offset-2"
              >
                View listing
              </Link>{" "}
              {claimedRank ? `(currently #${claimedRank})` : ""}.
            </span>
          </div>
          <Link href="/" className="text-xs text-muted-foreground hover:text-foreground">
            Dismiss
          </Link>
        </div>
      ) : null}

      {checkoutCancelled ? (
        <div className="mx-auto mb-5 max-w-2xl rounded-2xl border border-border bg-secondary px-4 py-3 text-center text-xs text-muted-foreground">
          Checkout was cancelled — no charges were made.
        </div>
      ) : null}

      {/* Claim Widget */}
      {board !== "daily" ? (
        <div className="mb-8">
          <ClaimForm
            board={board}
            claimSummary={data.claimSummary}
            selectedCategorySlug={selectedCategorySlug}
            prefillAmountDollars={prefillAmountDollars}
            prefillRequestId={prefillRequestId}
            focusRequestId={focusRequestId}
          />
        </div>
      ) : null}

      {/* Main Leaderboard + Sidebar */}
      <div className="grid gap-8 lg:grid-cols-[1fr_290px] lg:items-start">
        <div className="min-w-0">
          {data.entries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
              <div className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Sparkles className="size-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold">
                {board === "today"
                  ? "Nobody has claimed a rank since midnight UTC."
                  : board === "daily"
                    ? "No bids recorded for this UTC day."
                    : "The leaderboard is wide open."}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-xs text-muted-foreground sm:text-sm">
                Be the first to claim #1 starting at{" "}
                <span className="font-mono font-semibold text-foreground">
                  {formatUsd(siteConfig.pricing.minimumBidCents)}
                </span>
                . Equal bids stay ordered by who claimed first.
              </p>
              {board !== "daily" ? (
                <button
                  type="button"
                  onClick={() => {
                    setFocusRequestId((n) => n + 1);
                    document
                      .getElementById("claim-box")
                      ?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                  className="mt-5 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
                >
                  Claim #1 now
                </button>
              ) : null}
            </div>
          ) : (
            <div className="space-y-0.5">
              {data.entries.map((entry, idx) => {
                const showTopMilestone =
                  entry.rank === siteConfig.board.topMilestoneRank &&
                  data.totalCount > siteConfig.board.topMilestoneRank;
                const isPrevPodium = idx > 0 && data.entries[idx - 1].rank <= 3;

                return (
                  <Fragment key={entry.id}>
                    <RankingRow
                      entry={entry}
                      showDivider={idx > 0 && entry.rank > 3 && !isPrevPodium}
                      showCategoryLink={!selectedCategorySlug}
                      allowClaim={board !== "daily"}
                      onClaimRank={handleClaimRank}
                    />
                    {showTopMilestone ? (
                      <div
                        role="separator"
                        aria-label={`End of top ${siteConfig.board.topMilestoneRank}`}
                        className="flex items-center gap-3 px-3 py-5 md:gap-4 md:px-4 md:py-6"
                      >
                        <span className="h-0.5 flex-1 rounded-full bg-primary/30" />
                        <span className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-primary uppercase">
                          Top {siteConfig.board.topMilestoneRank}
                        </span>
                        <span className="h-0.5 flex-1 rounded-full bg-primary/30" />
                      </div>
                    ) : null}
                  </Fragment>
                );
              })}

              {/* Pagination */}
              {totalPages > 1 ? (
                <nav
                  aria-label="Ranking pages"
                  className="flex items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground"
                >
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={getPageHref(Math.max(1, pageNumber - 1))}
                      aria-disabled={pageNumber <= 1}
                      className={cn(
                        "rounded-lg border border-border px-3 py-1.5 font-medium",
                        pageNumber <= 1
                          ? "pointer-events-none opacity-45"
                          : "hover:bg-secondary hover:text-foreground"
                      )}
                    >
                      Previous
                    </Link>
                    <span className="px-2 font-mono tabular-nums">
                      Page {pageNumber} / {totalPages}
                    </span>
                    <Link
                      href={getPageHref(Math.min(totalPages, pageNumber + 1))}
                      aria-disabled={pageNumber >= totalPages}
                      className={cn(
                        "rounded-lg border border-border px-3 py-1.5 font-medium",
                        pageNumber >= totalPages
                          ? "pointer-events-none opacity-45"
                          : "hover:bg-secondary hover:text-foreground"
                      )}
                    >
                      Next
                    </Link>
                  </div>
                  <p className="tabular-nums">
                    {(pageNumber - 1) * data.pageSize + 1} –{" "}
                    {Math.min(pageNumber * data.pageSize, data.totalCount)} of{" "}
                    {data.totalCount.toLocaleString("en-US")}
                  </p>
                </nav>
              ) : null}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          {siteConfig.features.showTodaySidebar && board !== "today" ? (
            <section className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">
                  <Link href={todayHref} className="hover:text-primary">
                    Today&apos;s ranking
                  </Link>
                </h2>
                <Link
                  href={todayHref}
                  className="text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  See all →
                </Link>
              </div>

              {data.todayTopEntries.length === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  Nobody has claimed a rank since midnight UTC.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {data.todayTopEntries.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <Link
                        href={`/product/${encodeURIComponent(item.slug)}`}
                        className="flex min-w-0 items-center gap-2 hover:text-primary"
                      >
                        <span className="font-mono font-semibold text-primary">
                          #{item.rank}
                        </span>
                        <span className="truncate font-medium">{item.title}</span>
                      </Link>
                      <span className="shrink-0 font-mono font-semibold tabular-nums">
                        {formatUsd(item.boardAmountCents)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}

          {siteConfig.features.showLatestActivity ? (
            <section className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-2">
                <span className="relative inline-flex size-1.5 shrink-0">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75 motion-reduce:animate-none" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
                </span>
                <h2 className="text-sm font-semibold">Latest activity</h2>
              </div>

              {data.latestActivity.length === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  No bids placed yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {data.latestActivity.map((bid) => (
                    <li key={bid.id}>
                      <Link
                        href={`/product/${encodeURIComponent(bid.slug)}`}
                        className="block rounded-xl p-1.5 -mx-1.5 transition-colors hover:bg-secondary/70"
                      >
                        <p className="truncate text-xs font-medium text-foreground">
                          {bid.title}
                        </p>
                        <p className="mt-0.5 flex items-center justify-between text-[11px] text-muted-foreground">
                          <span className="font-mono tabular-nums">
                            {bid.resultingRank ? `at #${bid.resultingRank} · ` : ""}
                            {formatUsd(bid.resultingTotalCents)}
                          </span>
                          <span>{formatRelativeTime(bid.createdAt)}</span>
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}
        </aside>
      </div>

      {/* Bottom Live Stats Strip */}
      {siteConfig.features.showFooterStats ? (
        <section className="mt-12 rounded-2xl border border-border bg-card px-4 py-6 text-center">
          <p className="text-xs text-muted-foreground">
            Stats for{" "}
            <Link href="/about" className="font-medium text-foreground underline underline-offset-4">
              {siteConfig.brand.name}
            </Link>{" "}
            {launchDays > 0 ? `(${launchDays.toLocaleString("en-US")} days since launch)` : ""}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-4">
            <div>
              <p className="font-mono text-lg font-semibold tabular-nums sm:text-xl">
                {(visitorStats?.visitorsSinceLaunch ?? 1).toLocaleString("en-US")}
              </p>
              <p className="text-xs text-muted-foreground">visitors</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold tabular-nums sm:text-xl">
                {formatUsd(revenueData?.revenueCents ?? 0)}
              </p>
              <p className="text-xs text-muted-foreground">revenue</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold tabular-nums sm:text-xl">
                {(productStats?.totalProducts ?? data.totalCount).toLocaleString("en-US")}
              </p>
              <p className="text-xs text-muted-foreground">products added</p>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
