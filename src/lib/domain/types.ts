export type BoardKind = "all-time" | "today" | "daily";

export type IdentityType = "website" | "x-profile";

export interface BidEvent {
  id: string;
  listingId: string;
  identityKey: string;
  slug: string;
  title: string;
  categorySlug: string;
  deltaCents: number;
  resultingTotalCents: number;
  resultingRank: number | null;
  utcDate: string; // YYYY-MM-DD
  createdAt: string; // ISO
  paymentSessionId: string;
  paymentProvider: string;
}

export interface RankingEntry {
  id: string;
  identityKey: string;
  identityType: IdentityType;
  slug: string;
  sourceUrl: string;
  displayHost: string;
  title: string;
  description: string;
  iconUrl: string | null;
  categorySlug: string;
  amountCents: number; // total all-time spend (or board-scoped spend in projection)
  todayAmountCents: number;
  todayDate: string; // YYYY-MM-DD UTC of todayAmountCents
  clickCount: number;
  createdAt: string;
  updatedAt: string;
  lastBidAt: string;
  orderNumber: number; // tie-breaker: lower = earlier bidder stays ahead on equal amount
}

export interface RankedListingView extends RankingEntry {
  rank: number;
  boardAmountCents: number;
}

export interface ClaimSummary {
  topAmountCents: number | null;
  topIdentityKey: string | null;
  totalEntries: number;
}

export interface RankingPageResult {
  board: BoardKind;
  selectedCategorySlug: string | null;
  dateKey: string | null;
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  entries: RankedListingView[];
  claimSummary: ClaimSummary;
  todayTopEntries: RankedListingView[];
  latestActivity: BidEvent[];
}

export interface ClaimContextResult {
  topAmountCents: number | null;
  topIdentityKey: string | null;
  allTimeTopAmountCents: number | null;
  allTimeTopIdentityKey: string | null;
  boardStandingCents: number;
  allTimeStandingCents: number;
  claimRank: number | null;
  allTimeRank: number | null;
  todayRank: number | null;
  categoryRank: number | null;
  placementCategorySlug: string | null;
  categoryTopOtherCents: number | null;
  minimumTargetCents: number;
  chargeCents: number;
}

export interface DailyArchiveDay {
  dateKey: string;
  totalRevenueCents: number;
  listingCount: number;
  bidCount: number;
  topListing: RankedListingView | null;
}

export interface ProductDetailResult {
  entry: RankingEntry;
  allTimeRank: number;
  todayRank: number | null;
  categoryRank: number;
  categoryTodayRank: number | null;
  bids: BidEvent[];
}

export interface VisitorStats {
  liveVisitorCount: number;
  visitorsLast24Hours: number;
  visitorsLast90Days: number;
  visitorsSinceLaunch: number;
}

export interface CheckoutRecord {
  id: string;
  provider: string;
  status: "pending" | "paid" | "cancelled" | "failed";
  identityKey: string;
  identityType: IdentityType;
  sourceUrl: string;
  slug: string;
  displayHost: string;
  title: string;
  description: string;
  iconUrl: string | null;
  categorySlug: string;
  chargeCents: number;
  targetAllTimeCents: number;
  board: BoardKind;
  createdAt: string;
  completedAt: string | null;
  checkoutUrl: string;
  listingId: string | null;
}
