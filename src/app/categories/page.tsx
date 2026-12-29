import type { Metadata } from "next";
import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { siteConfig } from "@/config/site.config";
import { getLeaderboardRepository } from "@/lib/db";
import { formatUsd } from "@/lib/domain/pricing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Categories",
  description: "Browse all leaderboard categories.",
};

export default async function CategoriesPage() {
  const repo = getLeaderboardRepository();
  const stats = await repo.getCategoryStats();
  const bySlug = new Map(stats.map((s) => [s.slug, s]));

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Categories</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Each category has its own All-time and Today boards. One payment counts on both the main board and your chosen category.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {siteConfig.categories.map((cat) => {
          const stat = bySlug.get(cat.slug);
          return (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex size-8 items-center justify-center rounded-xl bg-secondary text-primary">
                    <CategoryIcon categorySlug={cat.slug} className="size-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold">{cat.name}</h2>
                    <p className="text-xs text-muted-foreground">
                      {stat?.count ?? 0} {(stat?.count ?? 0) === 1 ? "listing" : "listings"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-3 border-t border-border/70 pt-2.5 text-xs text-muted-foreground">
                {stat?.topEntry ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-foreground">
                      #1 {stat.topEntry.title}
                    </span>
                    <span className="shrink-0 font-mono font-semibold text-primary">
                      {formatUsd(stat.topEntry.boardAmountCents)}
                    </span>
                  </div>
                ) : (
                  <span>#1 open for {formatUsd(siteConfig.pricing.minimumBidCents)}</span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
