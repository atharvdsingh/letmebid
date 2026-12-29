import { NextResponse } from "next/server";
import { getLeaderboardRepository } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const rawLimit = Number(searchParams.get("limit") || "20");
  const limit = Number.isInteger(rawLimit) && rawLimit > 0 && rawLimit <= 50 ? rawLimit : 20;

  const repo = getLeaderboardRepository();
  const results = await repo.searchListings(query, limit);
  return NextResponse.json({ results });
}
