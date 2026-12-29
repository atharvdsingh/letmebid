import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import type { BidEvent, CheckoutRecord, RankingEntry } from "@/lib/domain/types";

export const MOCK_DB_COOKIE_NAME = "mock_leaderboard_state";
export const MOCK_CHECKOUT_COOKIE_NAME = "mock_checkout_session";

const MAX_COOKIE_CHARS = 3800;

export interface MockStoreState {
  listings: RankingEntry[];
  bids: BidEvent[];
  checkouts: Map<string, CheckoutRecord>;
  nextOrderNumber: number;
  pageViews: number;
}

interface SerializedMockState {
  v: 1;
  n: number;
  l: RankingEntry[];
  b: BidEvent[];
}

export async function readMockRequestCookies(): Promise<{
  persistedState: MockStoreState | null;
  hasSessionCookie: boolean;
}> {
  try {
    const cookieStore = await cookies();
    const dbRaw = cookieStore.get(MOCK_DB_COOKIE_NAME)?.value;
    const hasSessionCookie = Boolean(cookieStore.get(MOCK_CHECKOUT_COOKIE_NAME)?.value);

    if (!dbRaw) {
      return { persistedState: null, hasSessionCookie };
    }

    const inflated = inflateRawSync(Buffer.from(dbRaw, "base64url")).toString("utf8");
    const parsed = JSON.parse(inflated) as SerializedMockState;
    if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.l) || !Array.isArray(parsed.b)) {
      return { persistedState: null, hasSessionCookie };
    }

    return {
      persistedState: {
        listings: parsed.l,
        bids: parsed.b,
        checkouts: new Map<string, CheckoutRecord>(),
        nextOrderNumber: typeof parsed.n === "number" ? parsed.n : parsed.l.length + 1,
        pageViews: 1,
      },
      hasSessionCookie,
    };
  } catch {
    return { persistedState: null, hasSessionCookie: false };
  }
}

export function encodeMockStateCookie(state: MockStoreState): string {
  const encode = (listings: RankingEntry[], bids: BidEvent[]) => {
    const payload: SerializedMockState = {
      v: 1,
      n: state.nextOrderNumber,
      l: listings,
      b: bids,
    };
    return deflateRawSync(Buffer.from(JSON.stringify(payload), "utf8")).toString("base64url");
  };

  let encoded = encode(state.listings, state.bids);
  if (encoded.length <= MAX_COOKIE_CHARS) {
    return encoded;
  }

  // Trim older bid history events first if approaching browser 4KB cookie limit
  const trimmedBids = state.bids.slice(-20);
  encoded = encode(state.listings, trimmedBids);
  if (encoded.length <= MAX_COOKIE_CHARS) {
    return encoded;
  }

  // Trim descriptions if many listings exist in mock mode
  const compactListings = state.listings.map((item) => ({
    ...item,
    description: item.description.slice(0, 80),
  }));
  return encode(compactListings, trimmedBids.slice(-10));
}

export function writeMockStateCookie(response: NextResponse, state: MockStoreState): void {
  const value = encodeMockStateCookie(state);
  response.cookies.set(MOCK_DB_COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}
