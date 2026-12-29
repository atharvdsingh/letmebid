import { siteConfig, getCategoryOrFallback } from "@/config/site.config";
import {
  MAXIMUM_BID_CENTS,
  MINIMUM_BID_CENTS,
  firstPlaceMinimumCents,
} from "@/lib/domain/pricing";
import type {
  BidEvent,
  BoardKind,
  CheckoutRecord,
  ClaimContextResult,
  DailyArchiveDay,
  ProductDetailResult,
  RankedListingView,
  RankingEntry,
  RankingPageResult,
  VisitorStats,
} from "@/lib/domain/types";
import { getUtcDateKey } from "@/lib/utils";
import {
  type MockStoreState,
  readMockRequestCookies,
  writeMockStateCookie,
} from "./mock-cookie-persistence";
import type {
  CompleteCheckoutResult,
  CreateCheckoutRecordInput,
  GetClaimContextInput,
  GetRankingPageInput,
  LeaderboardRepository,
} from "./types";
import type { NextResponse } from "next/server";

declare global {
  var __rankbidMockStore: MockStoreState | undefined;
}

function getGlobalStore(): MockStoreState {
  if (!globalThis.__rankbidMockStore) {
    globalThis.__rankbidMockStore = {
      listings: [],
      bids: [],
      checkouts: new Map<string, CheckoutRecord>(),
      nextOrderNumber: 1,
      pageViews: 1,
    };
  }
  return globalThis.__rankbidMockStore;
}

function createEmptyStore(): MockStoreState {
  return {
    listings: [],
    bids: [],
    checkouts: new Map<string, CheckoutRecord>(),
    nextOrderNumber: 1,
    pageViews: 1,
  };
}

function sortEntriesForBoard(
  entries: RankingEntry[],
  getAmount: (e: RankingEntry) => number
): RankedListingView[] {
  return [...entries]
    .map((entry) => ({ entry, boardAmountCents: getAmount(entry) }))
    .filter((item) => item.boardAmountCents > 0)
    .sort((a, b) => {
      if (b.boardAmountCents !== a.boardAmountCents) {
        return b.boardAmountCents - a.boardAmountCents;
      }
      return a.entry.orderNumber - b.entry.orderNumber;
    })
    .map((item, idx) => ({
      ...item.entry,
      rank: idx + 1,
      boardAmountCents: item.boardAmountCents,
    }));
}

function computePredictedRank(
  boardEntries: Array<{ identityKey: string; amountCents: number; orderNumber: number }>,
  candidateIdentityKey: string | null,
  targetAmountCents: number
): number {
  const others = boardEntries.filter((e) => e.identityKey !== candidateIdentityKey);
  const higherCount = others.filter((e) => e.amountCents >= targetAmountCents).length;
  return higherCount + 1;
}

export class MockLeaderboardRepository implements LeaderboardRepository {
  readonly providerName = "mock";
  private requestStore: MockStoreState | null = null;
  private cookieBacked = false;

  private async resolveStore(): Promise<MockStoreState> {
    if (this.requestStore) return this.requestStore;

    const { persistedState, hasSessionCookie } = await readMockRequestCookies();
    if (persistedState) {
      this.requestStore = persistedState;
      this.cookieBacked = true;
      return this.requestStore;
    }

    if (hasSessionCookie) {
      this.requestStore = createEmptyStore();
      this.cookieBacked = true;
      return this.requestStore;
    }

    this.requestStore = getGlobalStore();
    this.cookieBacked = false;
    return this.requestStore;
  }

  async syncCookieOnResponse(response: NextResponse): Promise<void> {
    if (this.requestStore && this.cookieBacked) {
      writeMockStateCookie(response, this.requestStore);
    }
  }

  private rankListFromStore(
    store: MockStoreState,
    board: BoardKind,
    categorySlug?: string | null,
    dateKey?: string | null
  ): RankedListingView[] {
    const todayUtc = getUtcDateKey();

    let sourceEntries = store.listings;
    if (categorySlug) {
      sourceEntries = sourceEntries.filter((e) => e.categorySlug === categorySlug);
    }

    if (board === "all-time") {
      return sortEntriesForBoard(sourceEntries, (e) => e.amountCents);
    }

    if (board === "today") {
      return sortEntriesForBoard(sourceEntries, (e) =>
        e.todayDate === todayUtc ? e.todayAmountCents : 0
      );
    }

    const targetDay = dateKey || todayUtc;
    const spendByListingId = new Map<string, number>();
    for (const bid of store.bids) {
      if (bid.utcDate === targetDay) {
        spendByListingId.set(
          bid.listingId,
          (spendByListingId.get(bid.listingId) ?? 0) + bid.deltaCents
        );
      }
    }
    return sortEntriesForBoard(sourceEntries, (e) => spendByListingId.get(e.id) ?? 0);
  }

  async getRankingPage(input: GetRankingPageInput): Promise<RankingPageResult> {
    const store = await this.resolveStore();
    const pageSize = Math.max(1, input.pageSize ?? siteConfig.board.pageSize);
    const pageNumber = Math.max(1, input.page ?? 1);
    const selectedCategorySlug = input.categorySlug || null;
    const dateKey = input.dateKey || null;

    const ranked = this.rankListFromStore(store, input.board, selectedCategorySlug, dateKey);
    const totalCount = ranked.length;
    const start = (pageNumber - 1) * pageSize;
    const entries = ranked.slice(start, start + pageSize);

    const todayTopEntries = this.rankListFromStore(store, "today", selectedCategorySlug).slice(
      0,
      siteConfig.board.todaySidebarLimit
    );

    const latestActivity = [...store.bids]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, siteConfig.board.latestActivityLimit);

    return {
      board: input.board,
      selectedCategorySlug,
      dateKey,
      pageNumber,
      pageSize,
      totalCount,
      entries,
      claimSummary: {
        topAmountCents: ranked[0]?.boardAmountCents ?? null,
        topIdentityKey: ranked[0]?.identityKey ?? null,
        totalEntries: totalCount,
      },
      todayTopEntries,
      latestActivity,
    };
  }

  async getClaimContext(input: GetClaimContextInput): Promise<ClaimContextResult> {
    const store = await this.resolveStore();
    const todayUtc = getUtcDateKey();
    const existing = input.identityKey
      ? store.listings.find((e) => e.identityKey === input.identityKey) ?? null
      : null;

    const allTimeRanked = this.rankListFromStore(store, "all-time");
    const todayRanked = this.rankListFromStore(store, "today");
    const activeBoardRanked = this.rankListFromStore(
      store,
      input.board === "daily" ? "today" : input.board,
      input.categorySlug
    );

    const placementCategory =
      existing?.categorySlug ??
      input.placementCategorySlug ??
      input.categorySlug ??
      siteConfig.fallbackCategorySlug;

    const categoryRanked = this.rankListFromStore(store, "all-time", placementCategory);
    const categoryTopOther =
      categoryRanked.find((e) => e.identityKey !== (existing?.identityKey ?? null))
        ?.boardAmountCents ?? null;

    const allTimeTopAmountCents = allTimeRanked[0]?.boardAmountCents ?? null;
    const topAmountCents = activeBoardRanked[0]?.boardAmountCents ?? null;
    const allTimeStandingCents = existing?.amountCents ?? 0;
    const todayStandingCents =
      existing && existing.todayDate === todayUtc ? existing.todayAmountCents : 0;
    const boardStandingCents =
      input.board === "today" ? todayStandingCents : allTimeStandingCents;

    const minimumTargetCents = existing
      ? Math.min(MAXIMUM_BID_CENTS, existing.amountCents + siteConfig.pricing.incrementStepCents)
      : firstPlaceMinimumCents(topAmountCents);

    const targetAmountCents =
      input.amountCents && input.amountCents > 0
        ? Math.max(MINIMUM_BID_CENTS, Math.min(MAXIMUM_BID_CENTS, input.amountCents))
        : minimumTargetCents;

    const chargeCents = existing
      ? Math.max(0, targetAmountCents - existing.amountCents)
      : targetAmountCents;

    const newTodayTotal = todayStandingCents + chargeCents;

    const allTimeRank = computePredictedRank(
      allTimeRanked.map((e) => ({
        identityKey: e.identityKey,
        amountCents: e.boardAmountCents,
        orderNumber: e.orderNumber,
      })),
      existing?.identityKey ?? null,
      existing ? Math.max(existing.amountCents, targetAmountCents) : targetAmountCents
    );

    const todayRank = computePredictedRank(
      todayRanked.map((e) => ({
        identityKey: e.identityKey,
        amountCents: e.boardAmountCents,
        orderNumber: e.orderNumber,
      })),
      existing?.identityKey ?? null,
      newTodayTotal
    );

    const categoryRank = computePredictedRank(
      categoryRanked.map((e) => ({
        identityKey: e.identityKey,
        amountCents: e.boardAmountCents,
        orderNumber: e.orderNumber,
      })),
      existing?.identityKey ?? null,
      existing ? Math.max(existing.amountCents, targetAmountCents) : targetAmountCents
    );

    const claimRank = input.board === "today" ? todayRank : allTimeRank;

    return {
      topAmountCents,
      topIdentityKey: activeBoardRanked[0]?.identityKey ?? null,
      allTimeTopAmountCents,
      allTimeTopIdentityKey: allTimeRanked[0]?.identityKey ?? null,
      boardStandingCents,
      allTimeStandingCents,
      claimRank,
      allTimeRank,
      todayRank,
      categoryRank,
      placementCategorySlug: placementCategory,
      categoryTopOtherCents: categoryTopOther,
      minimumTargetCents,
      chargeCents,
    };
  }

  async getProductBySlug(slug: string): Promise<ProductDetailResult | null> {
    const store = await this.resolveStore();
    const decoded = decodeURIComponent(slug).toLowerCase();
    const entry = store.listings.find((e) => e.slug.toLowerCase() === decoded);
    if (!entry) return null;

    const allTime = this.rankListFromStore(store, "all-time");
    const today = this.rankListFromStore(store, "today");
    const catAllTime = this.rankListFromStore(store, "all-time", entry.categorySlug);
    const catToday = this.rankListFromStore(store, "today", entry.categorySlug);

    const allTimeRank = allTime.find((e) => e.id === entry.id)?.rank ?? 1;
    const todayRank = today.find((e) => e.id === entry.id)?.rank ?? null;
    const categoryRank = catAllTime.find((e) => e.id === entry.id)?.rank ?? 1;
    const categoryTodayRank = catToday.find((e) => e.id === entry.id)?.rank ?? null;

    const bids = store.bids
      .filter((b) => b.listingId === entry.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return {
      entry,
      allTimeRank,
      todayRank,
      categoryRank,
      categoryTodayRank,
      bids,
    };
  }

  async getListingByIdentityKey(identityKey: string): Promise<RankingEntry | null> {
    const store = await this.resolveStore();
    return store.listings.find((e) => e.identityKey === identityKey) ?? null;
  }

  async getDailyArchive(): Promise<DailyArchiveDay[]> {
    const store = await this.resolveStore();
    const dates = new Set<string>([getUtcDateKey()]);
    for (const bid of store.bids) {
      dates.add(bid.utcDate);
    }

    const sortedDates = [...dates].sort((a, b) => b.localeCompare(a));
    return sortedDates.map((dateKey) => {
      const dayBids = store.bids.filter((b) => b.utcDate === dateKey);
      const ranked = this.rankListFromStore(store, "daily", null, dateKey);
      const totalRevenueCents = dayBids.reduce((acc, b) => acc + b.deltaCents, 0);
      return {
        dateKey,
        totalRevenueCents,
        listingCount: ranked.length,
        bidCount: dayBids.length,
        topListing: ranked[0] ?? null,
      };
    });
  }

  async getCategoryStats(): Promise<
    Array<{ slug: string; count: number; topEntry: RankedListingView | null }>
  > {
    const store = await this.resolveStore();
    return siteConfig.categories.map((cat) => {
      const ranked = this.rankListFromStore(store, "all-time", cat.slug);
      return {
        slug: cat.slug,
        count: ranked.length,
        topEntry: ranked[0] ?? null,
      };
    });
  }

  async searchListings(query: string, limit = 20): Promise<RankedListingView[]> {
    const store = await this.resolveStore();
    const q = query.trim().toLowerCase();
    const ranked = this.rankListFromStore(store, "all-time");
    if (!q) return ranked.slice(0, limit);
    return ranked
      .filter((entry) => {
        const cat = getCategoryOrFallback(entry.categorySlug);
        return (
          entry.title.toLowerCase().includes(q) ||
          entry.displayHost.toLowerCase().includes(q) ||
          entry.slug.toLowerCase().includes(q) ||
          entry.description.toLowerCase().includes(q) ||
          cat.name.toLowerCase().includes(q) ||
          cat.shortName.toLowerCase().includes(q)
        );
      })
      .slice(0, limit);
  }

  async incrementClick(listingId: string): Promise<{ clickCount: number } | null> {
    const store = await this.resolveStore();
    const entry = store.listings.find((e) => e.id === listingId);
    if (!entry) return null;
    entry.clickCount += 1;
    entry.updatedAt = new Date().toISOString();
    return { clickCount: entry.clickCount };
  }

  async getTotalRevenueCents(): Promise<number> {
    const store = await this.resolveStore();
    return store.bids.reduce((sum, bid) => sum + bid.deltaCents, 0);
  }

  async getTotalProducts(): Promise<number> {
    const store = await this.resolveStore();
    return store.listings.length;
  }

  async getTodaySummaryStats(): Promise<{
    productsAddedToday: number;
    revenueTodayCents: number;
  }> {
    const store = await this.resolveStore();
    const todayUtc = getUtcDateKey();
    const todayBids = store.bids.filter((b) => b.utcDate === todayUtc);
    const uniqueListingsToday = new Set(todayBids.map((b) => b.listingId));
    const revenueTodayCents = todayBids.reduce((sum, b) => sum + b.deltaCents, 0);
    return {
      productsAddedToday: uniqueListingsToday.size,
      revenueTodayCents,
    };
  }

  async getVisitorStats(): Promise<VisitorStats> {
    const store = await this.resolveStore();
    store.pageViews += 1;
    return {
      liveVisitorCount: 1,
      visitorsLast24Hours: store.pageViews,
      visitorsLast90Days: store.pageViews,
      visitorsSinceLaunch: store.pageViews,
    };
  }

  async createCheckoutRecord(input: CreateCheckoutRecordInput): Promise<CheckoutRecord> {
    const store = await this.resolveStore();
    const record: CheckoutRecord = {
      ...input,
      status: "pending",
      createdAt: new Date().toISOString(),
      completedAt: null,
      listingId: null,
    };
    store.checkouts.set(record.id, record);
    return record;
  }

  async getCheckoutRecord(sessionId: string): Promise<CheckoutRecord | null> {
    const store = await this.resolveStore();
    return store.checkouts.get(sessionId) ?? null;
  }

  async restoreCheckoutRecord(record: CheckoutRecord): Promise<void> {
    const store = await this.resolveStore();
    if (!store.checkouts.has(record.id)) {
      store.checkouts.set(record.id, record);
    }
  }

  async completeCheckoutSession(sessionId: string): Promise<CompleteCheckoutResult | null> {
    const store = await this.resolveStore();
    const session = store.checkouts.get(sessionId);
    if (!session) return null;

    if (session.status === "paid" && session.listingId) {
      const existingEntry = store.listings.find((l) => l.id === session.listingId);
      const existingBid = store.bids.find((b) => b.paymentSessionId === sessionId);
      if (existingEntry && existingBid) {
        return {
          session,
          entry: existingEntry,
          bid: existingBid,
          alreadySettled: true,
        };
      }
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const todayUtc = getUtcDateKey(now);

    let entry = store.listings.find((e) => e.identityKey === session.identityKey) ?? null;
    if (entry) {
      const sameDay = entry.todayDate === todayUtc;
      entry.amountCents += session.chargeCents;
      entry.todayAmountCents = (sameDay ? entry.todayAmountCents : 0) + session.chargeCents;
      entry.todayDate = todayUtc;
      entry.lastBidAt = nowIso;
      entry.updatedAt = nowIso;
      if (session.title && (!entry.title || entry.title === entry.displayHost)) {
        entry.title = session.title;
      }
      if (session.description && !entry.description) {
        entry.description = session.description;
      }
      if (session.iconUrl && !entry.iconUrl) {
        entry.iconUrl = session.iconUrl;
      }
    } else {
      entry = {
        id: crypto.randomUUID(),
        identityKey: session.identityKey,
        identityType: session.identityType,
        slug: session.slug,
        sourceUrl: session.sourceUrl,
        displayHost: session.displayHost,
        title: session.title || session.displayHost,
        description: session.description || "",
        iconUrl: session.iconUrl,
        categorySlug: getCategoryOrFallback(session.categorySlug).slug,
        amountCents: session.chargeCents,
        todayAmountCents: session.chargeCents,
        todayDate: todayUtc,
        clickCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
        lastBidAt: nowIso,
        orderNumber: store.nextOrderNumber++,
      };
      store.listings.push(entry);
    }

    const allTimeRanked = this.rankListFromStore(store, "all-time");
    const resultingRank = allTimeRanked.find((e) => e.id === entry.id)?.rank ?? null;

    const bid: BidEvent = {
      id: crypto.randomUUID(),
      listingId: entry.id,
      identityKey: entry.identityKey,
      slug: entry.slug,
      title: entry.title,
      categorySlug: entry.categorySlug,
      deltaCents: session.chargeCents,
      resultingTotalCents: entry.amountCents,
      resultingRank,
      utcDate: todayUtc,
      createdAt: nowIso,
      paymentSessionId: session.id,
      paymentProvider: session.provider,
    };

    store.bids.push(bid);
    session.status = "paid";
    session.completedAt = nowIso;
    session.listingId = entry.id;
    store.checkouts.set(session.id, session);

    return {
      session,
      entry,
      bid,
      alreadySettled: false,
    };
  }

  async cancelCheckoutSession(sessionId: string): Promise<CheckoutRecord | null> {
    const store = await this.resolveStore();
    const session = store.checkouts.get(sessionId);
    if (!session) return null;
    if (session.status === "pending") {
      session.status = "cancelled";
      session.completedAt = new Date().toISOString();
      store.checkouts.set(session.id, session);
    }
    return session;
  }

  async updateListingCategory(listingId: string, categorySlug: string): Promise<RankingEntry | null> {
    const store = await this.resolveStore();
    const entry = store.listings.find((e) => e.id === listingId);
    if (!entry) return null;
    entry.categorySlug = getCategoryOrFallback(categorySlug).slug;
    entry.updatedAt = new Date().toISOString();
    return entry;
  }

  async deleteListing(listingId: string): Promise<boolean> {
    const store = await this.resolveStore();
    const prevLen = store.listings.length;
    store.listings = store.listings.filter((e) => e.id !== listingId);
    store.bids = store.bids.filter((b) => b.listingId !== listingId);
    return store.listings.length < prevLen;
  }
}
