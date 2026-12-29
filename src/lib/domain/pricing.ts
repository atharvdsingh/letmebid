import { siteConfig } from "@/config/site.config";

export const MINIMUM_BID_CENTS = siteConfig.pricing.minimumBidCents;
export const MAXIMUM_BID_CENTS = siteConfig.pricing.maximumBidCents;
export const FIRST_PLACE_STEP_CENTS = siteConfig.pricing.firstPlaceStepCents;
export const INCREMENT_STEP_CENTS = siteConfig.pricing.incrementStepCents;

export function centsToDollars(cents: number): number {
  return Math.floor(cents / 100);
}

export function dollarsToCents(dollars: number): number {
  return Math.round(dollars * 100);
}

export function formatUsd(cents: number | null): string {
  if (cents === null) return "—";
  const dollars = centsToDollars(cents);
  return `${siteConfig.pricing.currencySymbol}${dollars.toLocaleString("en-US")}`;
}

/**
 * Minimum total bid needed to claim #1 on a board.
 * If the board is empty, it is the base minimum ($10).
 * Otherwise it is current #1 + $5, capped at MAXIMUM_BID_CENTS.
 */
export function firstPlaceMinimumCents(topAmountCents: number | null): number {
  if (topAmountCents === null || topAmountCents <= 0) {
    return MINIMUM_BID_CENTS;
  }
  return Math.min(MAXIMUM_BID_CENTS, topAmountCents + FIRST_PLACE_STEP_CENTS);
}

/**
 * Minimum total bid needed to overtake a listing currently at `amountCents`.
 * Taking any slot below #1 requires +$1 above that slot (or +$5 for #1).
 */
export function nextMinimumCents(amountCents: number): number {
  return Math.min(MAXIMUM_BID_CENTS, Math.max(MINIMUM_BID_CENTS, amountCents + INCREMENT_STEP_CENTS));
}

export function validateWholeDollarAmount(dollars: number): { ok: true; cents: number } | { ok: false; error: string } {
  if (!Number.isFinite(dollars) || !Number.isInteger(dollars)) {
    return { ok: false, error: "Enter a whole dollar amount." };
  }
  const cents = dollarsToCents(dollars);
  if (cents < MINIMUM_BID_CENTS) {
    return {
      ok: false,
      error: `Minimum amount is ${formatUsd(MINIMUM_BID_CENTS)}.`,
    };
  }
  if (cents > MAXIMUM_BID_CENTS) {
    return {
      ok: false,
      error: `Maximum amount is ${formatUsd(MAXIMUM_BID_CENTS)}.`,
    };
  }
  return { ok: true, cents };
}
