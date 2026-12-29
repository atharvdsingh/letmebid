import { NextResponse } from "next/server";
import { getLeaderboardRepository } from "@/lib/db";
import { resolveListingIdentity } from "@/lib/domain/identity";
import type { BoardKind } from "@/lib/domain/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawBoard = searchParams.get("board");
  const board: BoardKind =
    rawBoard === "today" ? "today" : rawBoard === "daily" ? "daily" : "all-time";
  const categorySlug = searchParams.get("category") || null;
  const placementCategorySlug = searchParams.get("placementCategory") || null;

  let identityKey = searchParams.get("identityKey") || null;
  const queryUrl = searchParams.get("q");
  if (!identityKey && queryUrl) {
    const resolved = resolveListingIdentity(queryUrl);
    if (resolved.ok) {
      identityKey = resolved.identity.identityKey;
    }
  }

  const rawAmount = searchParams.get("amountCents");
  const parsedAmount = rawAmount !== null ? Number(rawAmount) : null;
  const amountCents =
    parsedAmount !== null && Number.isFinite(parsedAmount) && parsedAmount > 0
      ? Math.round(parsedAmount)
      : null;

  const repo = getLeaderboardRepository();
  const result = await repo.getClaimContext({
    board,
    categorySlug,
    placementCategorySlug,
    identityKey,
    amountCents,
  });

  return NextResponse.json(result);
}
