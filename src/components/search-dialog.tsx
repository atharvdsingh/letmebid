"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getCategoryOrFallback } from "@/config/site.config";
import { formatUsd } from "@/lib/domain/pricing";
import type { RankedListingView } from "@/lib/domain/types";
import { CategoryIcon } from "./category-icon";

export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RankedListingView[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        if (!res.ok) return;
        const json = (await res.json()) as { results?: RankedListingView[] };
        if (active) setResults(json.results ?? []);
      } finally {
        if (active) setLoading(false);
      }
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search"
        title="Search listings (Ctrl+K)"
        className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        <Search className="size-4" />
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-20 backdrop-blur-xs"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Search listings"
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-border px-3.5 py-2.5">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products, domains, @handles, or categories..."
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close search"
                className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {loading ? (
                <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                  Searching…
                </p>
              ) : results.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                  {query.trim()
                    ? "No matching listings found."
                    : "No listings on the board yet."}
                </p>
              ) : (
                <ul className="space-y-1">
                  {results.map((item) => {
                    const cat = getCategoryOrFallback(item.categorySlug);
                    return (
                      <li key={item.id}>
                        <Link
                          href={`/product/${encodeURIComponent(item.slug)}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-secondary"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="font-mono text-xs font-semibold text-primary">
                              #{item.rank}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{item.title}</p>
                              <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                                <CategoryIcon categorySlug={cat.slug} className="size-3" />
                                <span>{cat.shortName}</span>
                                <span>·</span>
                                <span className="truncate">{item.displayHost}</span>
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-sm font-semibold tabular-nums">
                            {formatUsd(item.amountCents)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
