"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, Sparkles, Trophy } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Fragment, useState } from "react";
import { getCategoryBySlug, getCategoryOrFallback, siteConfig } from "@/config/site.config";
import { formatUsd } from "@/lib/domain/pricing";
import type { BoardKind, RankingPageResult } from "@/lib/domain/types";
import { cn, daysSinceDate, formatRelativeTime } from "@/lib/utils";
import { CategoryIcon } from "./category-icon";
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
  const showTodayAside = siteConfig.features.showTodaySidebar && board === "all-time";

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

  function renderTodaySidebar(limit: number) {
    const entries = data.todayTopEntries.slice(0, limit);
    return (
      <section>
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold tracking-tight">
            <Link href={todayHref} className="inline-flex items-center gap-1.5 hover:text-primary">
              <span className="relative inline-flex size-1.5 shrink-0" aria-hidden="true">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75 motion-reduce:animate-none" />
                <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
              </span>
              <span>Today&apos;s ranking</span>
            </Link>
          </h2>
          <Link
            href={todayHref}
            className="shrink-0 text-xs font-medium text-primary hover:opacity-80"
          >
            See all →
          </Link>
        </div>

        {entries.length === 0 ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Nobody has claimed a rank since midnight UTC.
          </p>
        ) : (
          <ol className="flex flex-col divide-y divide-border/60">
            {entries.map((item) => {
              const cat = getCategoryOrFallback(item.categorySlug);
              return (
                <li key={item.id}>
                  <Link
                    href={`/product/${encodeURIComponent(item.slug)}`}
                    className="flex items-center gap-2 py-2 text-xs transition-colors hover:text-primary"
                  >
                    <span className="w-5 shrink-0 font-mono font-semibold text-muted-foreground">
                      #{item.rank}
                    </span>
                    <span className="inline-flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white dark:bg-card">
                      {item.iconUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.iconUrl} alt="" className="size-full object-cover" />
                      ) : (
                        <CategoryIcon categorySlug={cat.slug} className="size-3 text-primary/70" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium">{item.title}</span>
                    <span className="shrink-0 font-mono font-semibold tabular-nums text-primary">
                      {formatUsd(item.boardAmountCents)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    );
  }

  function renderLatestActivityStrip() {
    if (!siteConfig.features.showLatestActivity) return null;
    if (data.latestActivity.length === 0) return null;

    return (
      <section className="my-5">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <span className="relative inline-flex size-1.5 shrink-0" aria-hidden="true">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>
          <span>Latest activity</span>
        </div>

        <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-5">
          {data.latestActivity.map((bid) => {
            const cat = getCategoryOrFallback(bid.categorySlug);
            return (
              <li key={bid.id} className="min-w-0">
                <Link
                  href={`/product/${encodeURIComponent(bid.slug)}`}
                  className="grid h-full grid-cols-[auto_1fr] items-start gap-2 rounded-xl border border-border bg-card px-2.5 py-2 text-xs transition-colors hover:border-primary/40"
                >
                  <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-secondary text-primary/70">
                    <CategoryIcon categorySlug={cat.slug} className="size-3" />
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate font-semibold">{bid.title}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                      {bid.resultingRank ? `at #${bid.resultingRank} · ` : ""}
                      {formatUsd(bid.resultingTotalCents)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      {formatRelativeTime(bid.createdAt)}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Hero */}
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
            className="mx-auto mt-5 inline-flex items-center rounded-full border border-border bg-card p-1"
          >
            <Link
              role="tab"
              aria-selected={board === "all-time"}
              href={allTimeHref}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm",
                board === "all-time"
                  ? "bg-primary/12 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Trophy className="size-3.5" aria-hidden="true" />
              <span>All-time</span>
            </Link>
            <Link
              role="tab"
              aria-selected={board === "today"}
              href={todayHref}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm",
                board === "today"
                  ? "bg-primary/12 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Clock className="size-3.5" aria-hidden="true" />
              <span>Today</span>
            </Link>
          </div>
        ) : null}
      </div>

      {/* Subtle post-checkout confirmation */}
      {claimedSlug ? (
        <div className="mx-auto mb-5 flex max-w-2xl items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5 text-xs shadow-2xs sm:text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0 text-live" />
            <span>
              Rank claimed!{" "}
              <Link
                href={`/product/${encodeURIComponent(claimedSlug)}`}
                className="font-semibold text-primary underline underline-offset-2"
              >
                View listing
              </Link>
              {claimedRank ? (
                <span className="text-muted-foreground"> · currently #{claimedRank}</span>
              ) : null}
            </span>
          </div>
          <Link href={allTimeHref} className="text-xs text-muted-foreground hover:text-foreground">
            Dismiss
          </Link>
        </div>
      ) : null}

      {checkoutCancelled ? (
        <div className="mx-auto mb-5 max-w-2xl rounded-xl border border-border bg-secondary px-4 py-2.5 text-center text-xs text-muted-foreground">
          Checkout was cancelled — no charges were made.
        </div>
      ) : null}

      {/* Claim Form */}
      {board !== "daily" ? (
        <div className="mb-10">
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

      {/* Leaderboard + Borderless Today Sidebar */}
      <div
        id="leaderboard"
        className={cn(
          "flex scroll-mt-6 flex-col gap-6",
          showTodayAside && "md:grid md:grid-cols-[minmax(0,1fr)_15rem] md:items-start md:gap-8"
        )}
      >
        {showTodayAside ? (
          <aside className="hidden min-w-0 md:order-2 md:block">
            {renderTodaySidebar(siteConfig.board.todaySidebarLimit)}
          </aside>
        ) : null}

        <div className="min-w-0 md:order-1">
          {data.entries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
              <div className="mx-auto flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Sparkles className="size-5" />
              </div>
              <h2 className="mt-3.5 text-base font-semibold">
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
            <div>
              {data.entries.map((entry, idx) => {
                const showTopMilestone =
                  entry.rank === siteConfig.board.topMilestoneRank &&
                  data.totalCount > siteConfig.board.topMilestoneRank;
                const isPrevPodium = idx > 0 && data.entries[idx - 1].rank <= 3;
                const showInlineActivityAfterTen = entry.rank === 10;

                return (
                  <Fragment key={entry.id}>
                    <RankingRow
                      entry={entry}
                      showDivider={idx > 0 && entry.rank > 3 && !isPrevPodium}
                      showCategoryLink={!selectedCategorySlug}
                      allowClaim={board !== "daily"}
                      onClaimRank={handleClaimRank}
                    />
                    {entry.rank === 3 && showTodayAside ? (
                      <div className="py-4 md:hidden">
                        {renderTodaySidebar(siteConfig.board.todaySidebarMobileLimit)}
                      </div>
                    ) : null}
                    {showInlineActivityAfterTen ? renderLatestActivityStrip() : null}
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

              {/* If fewer than 10 entries, render Latest activity cleanly below the list */}
              {data.entries.length > 0 &&
              data.entries[data.entries.length - 1].rank < 10
                ? renderLatestActivityStrip()
                : null}

              {/* Mobile Today's ranking when fewer than 3 entries */}
              {data.entries.length > 0 &&
              data.entries[data.entries.length - 1].rank < 3 &&
              showTodayAside ? (
                <div className="pt-4 md:hidden">
                  {renderTodaySidebar(siteConfig.board.todaySidebarMobileLimit)}
                </div>
              ) : null}

              {/* Pagination */}
              {totalPages > 1 ? (
                <nav
                  aria-label="Ranking pages"
                  className="mt-4 flex items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground"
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
      </div>

      {/* Bottom Live Stats Strip */}
      {siteConfig.features.showFooterStats ? (
        <section className="mt-12 border-t border-border pt-8 text-center">
          <p className="text-xs text-muted-foreground">
            Stats for{" "}
            <Link href="/about" className="font-medium text-foreground underline underline-offset-4">
              {siteConfig.brand.name}
            </Link>{" "}
            {launchDays > 0 ? `(${launchDays.toLocaleString("en-US")} days since launch)` : ""}
          </p>
          <div className="mx-auto mt-4 grid max-w-md grid-cols-3 gap-4">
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
