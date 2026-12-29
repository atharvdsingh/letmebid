import { NextResponse } from "next/server";
import { getLeaderboardRepository } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const repo = getLeaderboardRepository();
  const totalProducts = await repo.getTotalProducts();
  return NextResponse.json({ totalProducts });
}
