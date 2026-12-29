"use client";

import { ChevronDown, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { siteConfig } from "@/config/site.config";
import {
  MAXIMUM_BID_CENTS,
  MINIMUM_BID_CENTS,
  centsToDollars,
  dollarsToCents,
  firstPlaceMinimumCents,
  formatUsd,
} from "@/lib/domain/pricing";
import type { BoardKind, ClaimContextResult, ClaimSummary } from "@/lib/domain/types";

export function ClaimForm({
  board,
  claimSummary,
  selectedCategorySlug,
  prefillAmountDollars,
  prefillRequestId,
  focusRequestId,
}: {
  board: BoardKind;
  claimSummary: ClaimSummary;
  selectedCategorySlug?: string | null;
  prefillAmountDollars?: number | null;
  prefillRequestId?: number;
  focusRequestId?: number;
}) {
  const defaultTargetCents = firstPlaceMinimumCents(claimSummary.topAmountCents);
  const minDollars = centsToDollars(MINIMUM_BID_CENTS);
  const maxDollars = centsToDollars(MAXIMUM_BID_CENTS);

  const [urlInput, setUrlInput] = useState("");
  const [amountInput, setAmountInput] = useState(
    String(centsToDollars(defaultTargetCents))
  );
  const [categorySlug, setCategorySlug] = useState(
    selectedCategorySlug || siteConfig.fallbackCategorySlug
  );
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [showCustomMeta, setShowCustomMeta] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customDescription, setCustomDescription] = useState("");

  const [context, setContext] = useState<ClaimContextResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const urlFieldRef = useRef<HTMLInputElement>(null);
  const userEditedAmount = useRef(false);

  useEffect(() => {
    if (selectedCategorySlug) {
      setCategorySlug(selectedCategorySlug);
    }
  }, [selectedCategorySlug]);

  useEffect(() => {
    if (!userEditedAmount.current) {
      setAmountInput(String(centsToDollars(defaultTargetCents)));
    }
  }, [defaultTargetCents]);

  useEffect(() => {
    if (prefillAmountDollars && prefillRequestId) {
      userEditedAmount.current = true;
      setAmountInput(String(prefillAmountDollars));
      urlFieldRef.current?.focus();
    }
  }, [prefillAmountDollars, prefillRequestId]);

  useEffect(() => {
    if (focusRequestId) {
      urlFieldRef.current?.focus();
    }
  }, [focusRequestId]);

  useEffect(() => {
    const parsedDollars = Number(amountInput);
    const amountCents =
      Number.isInteger(parsedDollars) && parsedDollars > 0
        ? dollarsToCents(parsedDollars)
        : defaultTargetCents;

    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          board,
          amountCents: String(amountCents),
          placementCategory: categorySlug,
        });
        if (selectedCategorySlug) params.set("category", selectedCategorySlug);
        if (urlInput.trim()) params.set("q", urlInput.trim());

        const res = await fetch(`/api/claim-context?${params.toString()}`);
        if (!res.ok) return;
        const json = (await res.json()) as ClaimContextResult;
        setContext(json);
      } catch {
        // Ignore transient preview errors
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [amountInput, board, categorySlug, defaultTargetCents, selectedCategorySlug, urlInput]);

  const numericDollars = Number(amountInput);
  const isValidDollars =
    Number.isInteger(numericDollars) &&
    numericDollars >= minDollars &&
    numericDollars <= maxDollars;

  function stepAmount(delta: number) {
    userEditedAmount.current = true;
    const base = Number.isInteger(numericDollars) ? numericDollars : minDollars;
    const next = Math.max(minDollars, Math.min(maxDollars, base + delta));
    setAmountInput(String(next));
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!urlInput.trim()) {
      setError("Paste a product URL or @handle.");
      urlFieldRef.current?.focus();
      return;
    }
    if (!isValidDollars) {
      setError(
        `Enter a whole dollar amount between ${formatUsd(MINIMUM_BID_CENTS)} and ${formatUsd(MAXIMUM_BID_CENTS)}.`
      );
      return;
    }
    if (!acceptedTerms) {
      setError("Please accept the rules and Terms of Service before checkout.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          urlOrHandle: urlInput.trim(),
          targetAmountDollars: numericDollars,
          categorySlug,
          board,
          acceptedTerms,
          title: customTitle.trim() || undefined,
          description: customDescription.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error || "Could not start checkout.");
        setSubmitting(false);
        return;
      }
      window.location.assign(data.url);
    } catch {
      setError("Could not start checkout. Try again in a moment.");
      setSubmitting(false);
    }
  }

  const effectiveChargeCents =
    context && context.allTimeStandingCents > 0
      ? Math.max(
          0,
          dollarsToCents(isValidDollars ? numericDollars : 0) - context.allTimeStandingCents
        )
      : dollarsToCents(isValidDollars ? numericDollars : 0);

  const predictedRank = context?.claimRank ?? 1;
  const isExistingListing = (context?.allTimeStandingCents ?? 0) > 0;

  return (
    <section id="claim-box" className="mx-auto w-full max-w-3xl scroll-mt-24">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-center gap-2.5 text-center">
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl">
            {predictedRank === 1 ? "Claim #1 for" : `Claim #${predictedRank} for`}
          </h2>

          <div className="inline-flex items-center rounded-full border border-border bg-white px-1.5 py-1 shadow-2xs dark:bg-card">
            <button
              type="button"
              onClick={() => stepAmount(-1)}
              aria-label="Decrease rank by one dollar"
              className="inline-flex size-7 items-center justify-center rounded-full text-primary transition-colors hover:bg-secondary"
            >
              <Minus className="size-4" />
            </button>

            <div className="flex items-center px-1.5 font-mono text-base font-semibold tabular-nums sm:text-lg">
              <span className="text-primary">{siteConfig.pricing.currencySymbol}</span>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Amount in dollars"
                value={amountInput}
                onChange={(e) => {
                  userEditedAmount.current = true;
                  const digitsOnly = e.target.value.replace(/[^\d]/g, "");
                  setAmountInput(digitsOnly);
                  setError(null);
                }}
                className="w-20 bg-transparent text-center outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => stepAmount(1)}
              aria-label="Increase rank by one dollar"
              className="inline-flex size-7 items-center justify-center rounded-full text-primary transition-colors hover:bg-secondary"
            >
              <Plus className="size-4" />
            </button>
          </div>
        </div>

        <div className="mx-auto flex max-w-2xl flex-col items-stretch gap-2.5 sm:flex-row">
          <input
            ref={urlFieldRef}
            type="text"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              setError(null);
            }}
            placeholder="Your product URL or @handle"
            aria-label="Your product URL or @handle"
            className="h-11 min-w-0 flex-1 rounded-xl border border-input bg-white px-3.5 text-sm shadow-2xs outline-none transition-colors placeholder:text-muted-foreground focus:border-primary dark:bg-card"
          />

          <div className="relative sm:w-48">
            <select
              aria-label="Category"
              value={
                isExistingListing && context?.placementCategorySlug
                  ? context.placementCategorySlug
                  : categorySlug
              }
              disabled={isExistingListing}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="h-11 w-full appearance-none rounded-xl border border-input bg-white pr-9 pl-3.5 text-sm shadow-2xs outline-none transition-colors focus:border-primary disabled:opacity-65 dark:bg-card"
            >
              {siteConfig.categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.shortName}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>

          <button
            type="submit"
            disabled={
              !siteConfig.pricing.checkoutEnabled ||
              submitting ||
              !urlInput.trim() ||
              !isValidDollars
            }
            className="h-11 shrink-0 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-xs transition-all hover:brightness-95 disabled:bg-secondary disabled:text-muted-foreground disabled:shadow-none"
          >
            {submitting
              ? "Starting…"
              : isExistingListing && effectiveChargeCents > 0
                ? `Raise (${formatUsd(effectiveChargeCents)})`
                : "Claim rank"}
          </button>
        </div>

        {context && urlInput.trim() ? (
          <p className="mx-auto max-w-xl text-center text-xs text-muted-foreground">
            {isExistingListing ? (
              <>
                Already on the board at{" "}
                <strong className="text-foreground">
                  {formatUsd(context.allTimeStandingCents)}
                </strong>
                . Checkout only charges the{" "}
                <strong className="text-primary">
                  {formatUsd(effectiveChargeCents)}
                </strong>{" "}
                difference.
              </>
            ) : (
              <>
                Estimated rank:{" "}
                <strong className="text-foreground">
                  #{context.allTimeRank ?? 1}
                </strong>{" "}
                All-time ·{" "}
                <strong className="text-foreground">
                  #{context.todayRank ?? 1}
                </strong>{" "}
                Today ·{" "}
                <strong className="text-foreground">
                  #{context.categoryRank ?? 1}
                </strong>{" "}
                in category
              </>
            )}
          </p>
        ) : null}

        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="size-3.5 cursor-pointer rounded accent-primary"
            />
            <span>
              I agree to the{" "}
              <Link href="/rules" className="underline underline-offset-2 hover:text-foreground">
                rules
              </Link>{" "}
              and{" "}
              <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">
                terms
              </Link>
              .
            </span>
          </label>

          <button
            type="button"
            onClick={() => setShowCustomMeta((v) => !v)}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <span>Optional title &amp; tagline</span>
            <ChevronDown
              className={`size-3.5 transition-transform ${showCustomMeta ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        {showCustomMeta ? (
          <div className="mx-auto grid max-w-2xl gap-2.5 rounded-xl border border-border bg-white p-3 sm:grid-cols-2 dark:bg-card">
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              maxLength={140}
              placeholder="Custom title (auto-fetched if empty)"
              className="h-9 rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-primary"
            />
            <input
              type="text"
              value={customDescription}
              onChange={(e) => setCustomDescription(e.target.value)}
              maxLength={280}
              placeholder="Short tagline (auto-fetched if empty)"
              className="h-9 rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-primary"
            />
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="text-center text-xs font-medium text-destructive">
            {error}
          </p>
        ) : null}
      </form>
    </section>
  );
}
