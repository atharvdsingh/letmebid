"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getCategoryOrFallback, siteConfig } from "@/config/site.config";
import { buildOutboundUrl } from "@/lib/domain/identity";
import {
  MAXIMUM_BID_CENTS,
  MINIMUM_BID_CENTS,
  centsToDollars,
  firstPlaceMinimumCents,
  formatUsd,
  nextMinimumCents,
} from "@/lib/domain/pricing";
import type { RankedListingView } from "@/lib/domain/types";
import { cn, formatRelativeTime } from "@/lib/utils";
import { CategoryIcon } from "./category-icon";

function getPodiumSurface(rank: number): {
  rowClassName: string;
  badgeClassName: string;
} | null {
  if (rank === 1) {
    return {
      rowClassName:
        "my-1.5 rounded-xl border-2 border-primary bg-primary/15 px-3 py-3 md:my-2.5 md:rounded-2xl md:px-4 md:py-3.5",
      badgeClassName:
        "rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground",
    };
  }
  if (rank === 2) {
    return {
      rowClassName:
        "my-1.5 rounded-xl border-2 border-primary/40 bg-primary/8 px-3 py-3 md:my-2 md:rounded-2xl md:px-4",
      badgeClassName:
        "rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground",
    };
  }
  if (rank === 3) {
    return {
      rowClassName:
        "mt-1.5 mb-1 rounded-xl border-2 border-primary/18 bg-primary/3 px-3 py-3 md:mt-2 md:rounded-2xl md:px-4",
      badgeClassName:
        "rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground",
    };
  }
  return null;
}

async function trackClick(rankingEntryId: string): Promise<number | null> {
  try {
    const res = await fetch("/api/clicks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rankingEntryId }),
      keepalive: true,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { clickCount?: number };
    return typeof json.clickCount === "number" ? json.clickCount : null;
  } catch {
    return null;
  }
}

export function RankingRow({
  entry,
  showDivider,
  showCategoryLink = true,
  allowClaim = true,
  onClaimRank,
}: {
  entry: RankedListingView;
  showDivider: boolean;
  showCategoryLink?: boolean;
  allowClaim?: boolean;
  onClaimRank?: (dollars: number) => void;
}) {
  const category = getCategoryOrFallback(entry.categorySlug);
  const podium = getPodiumSurface(entry.rank);
  const [clicks, setClicks] = useState(entry.clickCount);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setClicks(entry.clickCount);
  }, [entry.clickCount]);

  const minToOvertakeCents =
    entry.rank === 1
      ? firstPlaceMinimumCents(entry.boardAmountCents)
      : nextMinimumCents(entry.boardAmountCents);

  const canClaim =
    siteConfig.pricing.checkoutEnabled &&
    allowClaim &&
    minToOvertakeCents >= MINIMUM_BID_CENTS &&
    minToOvertakeCents <= MAXIMUM_BID_CENTS;

  const isRecent =
    Date.now() - new Date(entry.lastBidAt).getTime() <
    siteConfig.pricing.recentBidHighlightWindowMs;

  const outboundUrl = buildOutboundUrl(entry.sourceUrl);
  const showHost = entry.displayHost.toLowerCase() !== entry.title.toLowerCase();

  function handleOutboundClick() {
    setClicks((c) => c + 1);
    void trackClick(entry.id).then((updated) => {
      if (updated !== null) setClicks(updated);
    });
  }

  return (
    <article
      className={cn(
        "group relative transition-colors",
        podium
          ? podium.rowClassName
          : cn("px-2.5 py-3 md:px-3.5", showDivider && "border-t border-border")
      )}
    >
      {/* Full-row outbound link matching outbid.lol */}
      <a
        href={outboundUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${entry.title}`}
        onClick={handleOutboundClick}
        onAuxClick={(e) => {
          if (e.button === 1) handleOutboundClick();
        }}
        className="absolute inset-0 z-0 rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />

      <div className="pointer-events-none relative z-10 flex items-start gap-3">
        <div className="flex shrink-0 items-center gap-2.5 pt-0.5">
          <span
            className={cn(
              "inline-flex min-w-7 items-center justify-center font-mono text-xs tabular-nums",
              podium ? podium.badgeClassName : "font-medium text-muted-foreground"
            )}
          >
            #{entry.rank}
          </span>

          <div
            className={cn(
              "relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-white shadow-2xs dark:bg-card",
              entry.rank <= 3 ? "size-10" : "size-8 sm:size-9"
            )}
          >
            {entry.iconUrl && !imgFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={entry.iconUrl}
                alt=""
                className="size-full object-cover"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <CategoryIcon
                categorySlug={category.slug}
                className="size-4 text-primary/70"
              />
            )}
            {isRecent ? (
              <span
                title="Recently bid"
                className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border border-background bg-live"
              />
            ) : null}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p
              className={cn(
                "min-w-0 truncate text-sm transition-colors group-hover:text-primary md:text-base",
                podium ? "font-semibold" : "font-medium"
              )}
            >
              {entry.title}
            </p>

            <span className="shrink-0 font-mono text-sm font-semibold tabular-nums md:text-base">
              {formatUsd(entry.boardAmountCents)}
            </span>
          </div>

          {entry.description ? (
            <p
              className={cn(
                "mt-0.5 text-xs text-muted-foreground md:text-sm",
                podium ? "line-clamp-3" : "line-clamp-1"
              )}
            >
              {entry.description}
            </p>
          ) : null}

          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted-foreground/85 md:text-xs">
            {showCategoryLink ? (
              <>
                <Link
                  href={`/category/${category.slug}`}
                  className="pointer-events-auto inline-flex items-center gap-1 font-medium text-foreground/80 transition-colors hover:text-primary"
                >
                  <CategoryIcon categorySlug={category.slug} className="size-3" />
                  <span>{category.shortName}</span>
                </Link>
                <span aria-hidden="true">·</span>
              </>
            ) : null}
            <time dateTime={entry.lastBidAt}>
              {formatRelativeTime(entry.lastBidAt)}
            </time>
            {showHost ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-muted-foreground">{entry.displayHost}</span>
              </>
            ) : null}
            {clicks > 0 ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {clicks.toLocaleString("en-US")} {clicks === 1 ? "click" : "clicks"}
                </span>
              </>
            ) : null}
            <span aria-hidden="true">·</span>
            <Link
              href={`/product/${encodeURIComponent(entry.slug)}`}
              className="pointer-events-auto font-medium transition-colors hover:text-primary"
            >
              see details
            </Link>
          </p>
        </div>
      </div>

      {/* Hover / focus-revealed floating claim pill matching outbid.lol */}
      {canClaim && onClaimRank ? (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onClaimRank(centsToDollars(minToOvertakeCents));
          }}
          className={cn(
            "absolute left-1/2 z-20 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-semibold whitespace-nowrap text-primary-foreground shadow-sm transition-opacity duration-150",
            podium ? "top-0 -translate-y-1/2" : "top-2",
            "opacity-0 pointer-events-none group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100"
          )}
        >
          claim this rank for {formatUsd(minToOvertakeCents)}
        </button>
      ) : null}
    </article>
  );
}
