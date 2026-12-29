"use client";

import { CheckCircle2, CreditCard, ShieldCheck, XCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { getCategoryOrFallback, siteConfig } from "@/config/site.config";
import { formatUsd } from "@/lib/domain/pricing";
import type { CheckoutRecord } from "@/lib/domain/types";

function MockCheckoutContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("sessionId");

  const [session, setSession] = useState<CheckoutRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) {
      setError("Missing checkout sessionId.");
      setLoading(false);
      return;
    }

    fetch(`/api/checkout/mock?sessionId=${encodeURIComponent(sessionId)}`)
      .then(async (res) => {
        const data = (await res.json()) as { session?: CheckoutRecord; error?: string };
        if (!res.ok || !data.session) {
          throw new Error(data.error || "Checkout session not found.");
        }
        setSession(data.session);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load session.");
      })
      .finally(() => setLoading(false));
  }, [sessionId]);

  async function handleAction(action: "complete" | "cancel") {
    if (!sessionId) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/checkout/mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, action }),
      });
      const data = (await res.json()) as { redirectUrl?: string; error?: string };
      if (!res.ok || !data.redirectUrl) {
        setError(data.error || "Failed to process simulated checkout.");
        setSubmitting(false);
        return;
      }
      window.location.assign(data.redirectUrl);
    } catch {
      setError("Network error while processing simulated checkout.");
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-muted-foreground">
        Loading simulated checkout…
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-2xl border border-border bg-card p-6">
          <XCircle className="mx-auto size-8 text-destructive" />
          <h1 className="mt-3 text-lg font-semibold">Checkout unavailable</h1>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {error || "Session expired or server restarted."}
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex h-9 items-center rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground"
          >
            Return to leaderboard
          </Link>
        </div>
      </div>
    );
  }

  const category = getCategoryOrFallback(session.categorySlug);

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
        <div className="flex items-center justify-between gap-2 border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-8 items-center justify-center rounded-xl bg-primary/12 text-primary">
              <CreditCard className="size-4" />
            </span>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                {siteConfig.brand.name} · Simulated Payment Adapter
              </p>
              <h1 className="text-base font-semibold">Confirm rank claim</h1>
            </div>
          </div>
          <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            Test mode
          </span>
        </div>

        <dl className="mt-4 space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Listing</dt>
            <dd className="truncate font-medium">{session.title}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Target</dt>
            <dd className="truncate font-mono text-xs text-muted-foreground">
              {session.displayHost}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Category</dt>
            <dd>{category.name}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Resulting total rank value</dt>
            <dd className="font-mono font-semibold">
              {formatUsd(session.targetAllTimeCents)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-border pt-3 text-base font-semibold">
            <dt>Simulated charge today</dt>
            <dd className="font-mono text-primary">
              {formatUsd(session.chargeCents)}
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex items-start gap-2 rounded-xl bg-secondary/70 p-3 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
          <p>
            No real payment is processed. This simulated provider mirrors the exact redirect and settlement lifecycle used by Stripe / Dodo Payments webhooks.
          </p>
        </div>

        {error ? (
          <p className="mt-3 text-center text-xs font-medium text-destructive">{error}</p>
        ) : null}

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleAction("complete")}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <CheckCircle2 className="size-4" />
            <span>
              {submitting
                ? "Confirming…"
                : `Simulate payment (${formatUsd(session.chargeCents)})`}
            </span>
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => handleAction("cancel")}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-background px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MockCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-muted-foreground">
          Loading checkout…
        </div>
      }
    >
      <MockCheckoutContent />
    </Suspense>
  );
}
