import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryIcon } from "@/components/category-icon";
import { ProductVisitButton } from "@/components/product-visit-button";
import { getCategoryOrFallback } from "@/config/site.config";
import { getLeaderboardRepository } from "@/lib/db";
import { buildOutboundUrl } from "@/lib/domain/identity";
import { formatUsd } from "@/lib/domain/pricing";
import { formatRelativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const repo = getLeaderboardRepository();
  const detail = await repo.getProductBySlug(slug);
  if (!detail) notFound();

  const { entry, allTimeRank, todayRank, categoryRank, categoryTodayRank, bids } =
    detail;
  const category = getCategoryOrFallback(entry.categorySlug);
  const outboundUrl = buildOutboundUrl(entry.sourceUrl);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        <span>Back to leaderboard</span>
      </Link>

      <div className="mt-5 rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-secondary">
              {entry.iconUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={entry.iconUrl}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <CategoryIcon
                  categorySlug={category.slug}
                  className="size-5 text-primary"
                />
              )}
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                {entry.title}
              </h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>{entry.displayHost}</span>
                <span>·</span>
                <Link
                  href={`/category/${category.slug}`}
                  className="inline-flex items-center gap-1 font-medium text-foreground hover:text-primary"
                >
                  <CategoryIcon categorySlug={category.slug} className="size-3" />
                  <span>{category.name}</span>
                </Link>
              </p>
            </div>
          </div>

          <div className="text-right">
            <p className="font-mono text-2xl font-bold tabular-nums text-foreground">
              {formatUsd(entry.amountCents)}
            </p>
            <p className="text-xs text-muted-foreground">total spend</p>
          </div>
        </div>

        {entry.description ? (
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {entry.description}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
          <ProductVisitButton
            listingId={entry.id}
            href={outboundUrl}
            initialClicks={entry.clickCount}
          />
          <Link
            href="/"
            className="text-xs font-medium text-primary hover:underline underline-offset-4"
          >
            Raise rank on leaderboard →
          </Link>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="font-mono text-xl font-semibold text-primary">#{allTimeRank}</p>
          <p className="mt-1 text-xs text-muted-foreground">All-time rank</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="font-mono text-xl font-semibold">
            {todayRank ? `#${todayRank}` : "—"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Today UTC rank</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="font-mono text-xl font-semibold">#{categoryRank}</p>
          <p className="mt-1 text-xs text-muted-foreground">Category rank</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="font-mono text-xl font-semibold">
            {categoryTodayRank ? `#${categoryTodayRank}` : "—"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Category today</p>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-sm font-semibold">Bid history</h2>
        {bids.length === 0 ? (
          <p className="mt-3 text-xs text-muted-foreground">No bids recorded.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {bids.map((bid) => (
              <li
                key={bid.id}
                className="flex items-center justify-between gap-3 py-2.5 text-xs"
              >
                <div>
                  <span className="font-mono font-semibold text-foreground">
                    +{formatUsd(bid.deltaCents)}
                  </span>
                  <span className="text-muted-foreground">
                    {" "}
                    → total {formatUsd(bid.resultingTotalCents)}
                  </span>
                  <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
                    {bid.paymentProvider}
                  </span>
                </div>
                <span className="text-muted-foreground">
                  {formatRelativeTime(bid.createdAt)} · {bid.utcDate}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
