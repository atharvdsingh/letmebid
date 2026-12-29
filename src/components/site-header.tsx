"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site.config";
import type { VisitorStats } from "@/lib/domain/types";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "./category-icon";
import { SearchDialog } from "./search-dialog";
import { ThemeToggle } from "./theme-toggle";

function getBoardContext(pathname: string): {
  isBoardRoute: boolean;
  isToday: boolean;
  activeCategory: string | null;
} {
  if (pathname === "/") {
    return { isBoardRoute: true, isToday: false, activeCategory: null };
  }
  if (pathname === "/today") {
    return { isBoardRoute: true, isToday: true, activeCategory: null };
  }
  if (pathname.startsWith("/category/")) {
    const parts = pathname.split("/").filter(Boolean);
    return {
      isBoardRoute: true,
      isToday: parts[2] === "today",
      activeCategory: parts[1] ?? null,
    };
  }
  return { isBoardRoute: false, isToday: false, activeCategory: null };
}

export function SiteHeader() {
  const pathname = usePathname();
  const { isBoardRoute, isToday, activeCategory } = getBoardContext(pathname);

  const { data: visitors } = useQuery<VisitorStats>({
    queryKey: ["visitors"],
    queryFn: async () => {
      const res = await fetch("/api/visitors");
      if (!res.ok) throw new Error("Failed to load visitor stats");
      return res.json();
    },
    enabled: siteConfig.features.showLiveVisitors,
    staleTime: 180_000,
  });

  const allHref = isToday ? "/today" : "/";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 font-semibold tracking-tight text-foreground transition-opacity hover:opacity-85"
          >
            <span className="inline-flex size-7 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground shadow-xs">
              #1
            </span>
            <span className="text-sm sm:text-base">{siteConfig.brand.name}</span>
          </Link>

          {siteConfig.features.showLiveVisitors ? (
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground sm:inline-flex">
              <span className="relative inline-flex size-2 shrink-0">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-live opacity-75 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-live" />
              </span>
              <span className="tabular-nums">
                {visitors ? `${visitors.liveVisitorCount} online · ${visitors.visitorsLast24Hours} today` : "live"}
              </span>
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <nav aria-label="Main" className="flex items-center gap-1 sm:gap-1.5">
            {siteConfig.navigation.headerLinks.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                    active
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {siteConfig.features.showSearch ? <SearchDialog /> : null}
          {siteConfig.features.showThemeToggle ? <ThemeToggle /> : null}
        </div>
      </div>

      {isBoardRoute ? (
        <div className="border-t border-border/70 bg-background/70">
          <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2 sm:px-6">
            <nav
              aria-label="Ranking categories"
              className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto"
            >
              <Link
                href={allHref}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  activeCategory === null
                    ? "border-primary/40 bg-primary/12 text-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                All
              </Link>
              {siteConfig.categories.map((cat) => {
                const href = isToday
                  ? `/category/${cat.slug}/today`
                  : `/category/${cat.slug}`;
                const active = activeCategory === cat.slug;
                return (
                  <Link
                    key={cat.slug}
                    href={href}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                      active
                        ? "border-primary/40 bg-primary/12 text-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
                    )}
                  >
                    <CategoryIcon categorySlug={cat.slug} className="size-3" />
                    <span>{cat.shortName}</span>
                  </Link>
                );
              })}
            </nav>
            <Link
              href="/categories"
              className="shrink-0 rounded-full border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              Explore
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
