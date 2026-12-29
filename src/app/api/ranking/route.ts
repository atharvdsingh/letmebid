import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site.config";
import { getLeaderboardRepository } from "@/lib/db";
import type { BoardKind } from "@/lib/domain/types";
import { isValidUtcDateKey } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawBoard = searchParams.get("board");
  const board: BoardKind =
    rawBoard === "today" ? "today" : rawBoard === "daily" ? "daily" : "all-time";
  const categorySlug = searchParams.get("category") || null;
  const rawDate = searchParams.get("date");
  const dateKey = rawDate && isValidUtcDateKey(rawDate) ? rawDate : null;
  const rawPage = Number(searchParams.get("page") || "1");
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const repo = getLeaderboardRepository();
  const data = await repo.getRankingPage({
    board,
    categorySlug,
    dateKey,
    page,
    pageSize: siteConfig.board.pageSize,
  });

  return NextResponse.json(data);
}
