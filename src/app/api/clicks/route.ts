import { NextResponse } from "next/server";
import { z } from "zod";
import { getLeaderboardRepository } from "@/lib/db";

export const dynamic = "force-dynamic";

const ClickSchema = z.object({
  rankingEntryId: z.string().min(1),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = ClickSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid rankingEntryId." }, { status: 400 });
  }

  const repo = getLeaderboardRepository();
  const result = await repo.incrementClick(parsed.data.rankingEntryId);
  if (!result) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  return NextResponse.json(result);
}
