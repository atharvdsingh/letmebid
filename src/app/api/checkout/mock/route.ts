import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getLeaderboardRepository } from "@/lib/db";
import { MOCK_CHECKOUT_COOKIE_NAME } from "@/lib/db/mock-cookie-persistence";
import { MockLeaderboardRepository } from "@/lib/db/mock-repository";
import type { CheckoutRecord } from "@/lib/domain/types";

export const dynamic = "force-dynamic";

async function findOrRestoreSession(
  repo: ReturnType<typeof getLeaderboardRepository>,
  sessionId: string
): Promise<CheckoutRecord | null> {
  const existing = await repo.getCheckoutRecord(sessionId);
  if (existing) return existing;

  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(MOCK_CHECKOUT_COOKIE_NAME)?.value;
  if (!rawCookie || !repo.restoreCheckoutRecord) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(rawCookie, "base64url").toString("utf8")
    ) as CheckoutRecord;
    if (parsed && parsed.id === sessionId && parsed.provider === "mock") {
      await repo.restoreCheckoutRecord(parsed);
      return await repo.getCheckoutRecord(sessionId);
    }
  } catch {
    return null;
  }
  return null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId");
  if (!sessionId) {
    return NextResponse.json({ error: "Missing sessionId." }, { status: 400 });
  }

  const repo = getLeaderboardRepository();
  const session = await findOrRestoreSession(repo, sessionId);
  if (!session) {
    return NextResponse.json({ error: "Checkout session not found." }, { status: 404 });
  }

  return NextResponse.json({ session });
}

const MockActionSchema = z.object({
  sessionId: z.string().min(1),
  action: z.enum(["complete", "cancel"]),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = MockActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  const repo = getLeaderboardRepository();
  const session = await findOrRestoreSession(repo, parsed.data.sessionId);
  if (!session) {
    return NextResponse.json({ error: "Checkout session not found." }, { status: 404 });
  }

  if (parsed.data.action === "cancel") {
    const cancelled = await repo.cancelCheckoutSession(parsed.data.sessionId);
    if (!cancelled) {
      return NextResponse.json({ error: "Checkout session not found." }, { status: 404 });
    }
    const base = cancelled.board === "today" ? "/today" : "/";
    const response = NextResponse.json({
      status: "cancelled",
      redirectUrl: `${base}?checkout=cancelled`,
    });
    response.cookies.delete(MOCK_CHECKOUT_COOKIE_NAME);
    return response;
  }

  const completed = await repo.completeCheckoutSession(parsed.data.sessionId);
  if (!completed) {
    return NextResponse.json({ error: "Checkout session not found." }, { status: 404 });
  }

  const base = completed.session.board === "today" ? "/today" : "/";
  const response = NextResponse.json({
    status: "paid",
    redirectUrl: `${base}?claimed=${encodeURIComponent(completed.entry.slug)}&rank=${completed.bid.resultingRank ?? 1}`,
    entry: completed.entry,
    bid: completed.bid,
  });

  if (repo instanceof MockLeaderboardRepository) {
    await repo.syncCookieOnResponse(response);
  }
  response.cookies.delete(MOCK_CHECKOUT_COOKIE_NAME);
  return response;
}
