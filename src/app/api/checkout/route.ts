import { NextResponse } from "next/server";
import { z } from "zod";
import { siteConfig, getCategoryOrFallback } from "@/config/site.config";
import { getLeaderboardRepository } from "@/lib/db";
import { MOCK_CHECKOUT_COOKIE_NAME } from "@/lib/db/mock-cookie-persistence";
import { resolveListingIdentity } from "@/lib/domain/identity";
import { fetchListingMetadata } from "@/lib/domain/metadata";
import {
  MAXIMUM_BID_CENTS,
  MINIMUM_BID_CENTS,
  firstPlaceMinimumCents,
  formatUsd,
  nextMinimumCents,
  validateWholeDollarAmount,
} from "@/lib/domain/pricing";
import { getPaymentProvider } from "@/lib/payments";

export const dynamic = "force-dynamic";

const CheckoutRequestSchema = z.object({
  urlOrHandle: z.string().min(1).max(500),
  targetAmountDollars: z.number(),
  categorySlug: z.string().optional(),
  board: z.enum(["all-time", "today", "daily"]).default("all-time"),
  acceptedTerms: z.boolean().refine((v) => v === true, {
    message: "Accept the rules and Terms of Service before checkout.",
  }),
  title: z.string().max(140).optional(),
  description: z.string().max(280).optional(),
});

export async function POST(request: Request) {
  if (!siteConfig.pricing.checkoutEnabled) {
    return NextResponse.json(
      { error: siteConfig.pricing.checkoutPausedMessage },
      { status: 503 }
    );
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = CheckoutRequestSchema.safeParse(json);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "Invalid checkout details.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const amountCheck = validateWholeDollarAmount(parsed.data.targetAmountDollars);
  if (!amountCheck.ok) {
    return NextResponse.json({ error: amountCheck.error }, { status: 400 });
  }

  const identityResult = resolveListingIdentity(parsed.data.urlOrHandle);
  if (!identityResult.ok) {
    return NextResponse.json({ error: identityResult.error }, { status: 400 });
  }

  const identity = identityResult.identity;
  const targetAmountCents = amountCheck.cents;
  const repo = getLeaderboardRepository();

  const existing = await repo.getListingByIdentityKey(identity.identityKey);
  const allTimePage = await repo.getRankingPage({ board: "all-time", page: 1, pageSize: 1 });
  const currentTop = allTimePage.entries[0] ?? null;

  if (existing) {
    const minRaise = nextMinimumCents(existing.amountCents);
    if (existing.amountCents >= MAXIMUM_BID_CENTS) {
      return NextResponse.json(
        { error: `This listing is already at the maximum of ${formatUsd(MAXIMUM_BID_CENTS)}.` },
        { status: 400 }
      );
    }
    if (targetAmountCents < minRaise) {
      return NextResponse.json(
        {
          error: `Already listed at ${formatUsd(existing.amountCents)}. Raise to at least ${formatUsd(minRaise)}.`,
        },
        { status: 400 }
      );
    }
  } else if (targetAmountCents < MINIMUM_BID_CENTS) {
    return NextResponse.json(
      { error: `Minimum bid is ${formatUsd(MINIMUM_BID_CENTS)}.` },
      { status: 400 }
    );
  }

  // Enforce +$5 rule when overtaking another listing at #1
  if (
    currentTop &&
    currentTop.identityKey !== identity.identityKey &&
    targetAmountCents > currentTop.boardAmountCents
  ) {
    const minFirstPlace = firstPlaceMinimumCents(currentTop.boardAmountCents);
    if (targetAmountCents < minFirstPlace) {
      return NextResponse.json(
        {
          error: `Taking #1 costs at least ${formatUsd(minFirstPlace)} (${formatUsd(siteConfig.pricing.firstPlaceStepCents)} above current #1).`,
        },
        { status: 400 }
      );
    }
  }

  const chargeCents = existing ? targetAmountCents - existing.amountCents : targetAmountCents;
  const category = getCategoryOrFallback(existing?.categorySlug ?? parsed.data.categorySlug);

  const meta = existing
    ? {
        title: parsed.data.title?.trim() || existing.title,
        description: parsed.data.description?.trim() || existing.description,
        iconUrl: existing.iconUrl,
      }
    : await fetchListingMetadata(identity, {
        title: parsed.data.title,
        description: parsed.data.description,
      });

  const sessionId = crypto.randomUUID();
  const origin = new URL(request.url).origin;
  const paymentProvider = getPaymentProvider();

  try {
    const created = await paymentProvider.createCheckoutSession({
      sessionId,
      identityKey: identity.identityKey,
      identityType: identity.identityType,
      sourceUrl: identity.sourceUrl,
      slug: identity.slug,
      displayHost: identity.displayHost,
      title: meta.title,
      description: meta.description,
      iconUrl: meta.iconUrl,
      categorySlug: category.slug,
      chargeCents,
      targetAllTimeCents: targetAmountCents,
      board: parsed.data.board,
      origin,
    });

    const checkoutRecord = await repo.createCheckoutRecord({
      id: created.sessionId,
      provider: created.provider,
      identityKey: identity.identityKey,
      identityType: identity.identityType,
      sourceUrl: identity.sourceUrl,
      slug: identity.slug,
      displayHost: identity.displayHost,
      title: meta.title,
      description: meta.description,
      iconUrl: meta.iconUrl,
      categorySlug: category.slug,
      chargeCents,
      targetAllTimeCents: targetAmountCents,
      board: parsed.data.board,
      checkoutUrl: created.checkoutUrl,
    });

    const response = NextResponse.json({
      sessionId: created.sessionId,
      provider: created.provider,
      url: created.checkoutUrl,
      chargeCents,
      targetAllTimeCents: targetAmountCents,
    });

    if (paymentProvider.isSimulated) {
      response.cookies.set(
        MOCK_CHECKOUT_COOKIE_NAME,
        Buffer.from(JSON.stringify(checkoutRecord), "utf8").toString("base64url"),
        { httpOnly: true, sameSite: "lax", path: "/", maxAge: 3600 }
      );
    }

    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not start checkout.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
