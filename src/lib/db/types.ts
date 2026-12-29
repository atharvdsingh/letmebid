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

export interface GetRankingPageInput {
  board: BoardKind;
  categorySlug?: string | null;
  dateKey?: string | null;
  page?: number;
  pageSize?: number;
}

export interface GetClaimContextInput {
  board: BoardKind;
  categorySlug?: string | null;
  placementCategorySlug?: string | null;
  identityKey?: string | null;
  amountCents?: number | null;
}

export interface CreateCheckoutRecordInput {
  id: string;
  provider: string;
  identityKey: string;
  identityType: RankingEntry["identityType"];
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
  checkoutUrl: string;
}

export interface CompleteCheckoutResult {
  session: CheckoutRecord;
  entry: RankingEntry;
  bid: BidEvent;
  alreadySettled: boolean;
}

/**
 * Modular database repository contract.
 * Swap `MockLeaderboardRepository` for a PostgreSQL / Drizzle / Prisma / Supabase
 * implementation by registering it in `src/lib/db/index.ts`.
 */
export interface LeaderboardRepository {
  readonly providerName: string;

  getRankingPage(input: GetRankingPageInput): Promise<RankingPageResult>;
  getClaimContext(input: GetClaimContextInput): Promise<ClaimContextResult>;
  getProductBySlug(slug: string): Promise<ProductDetailResult | null>;
  getListingByIdentityKey(identityKey: string): Promise<RankingEntry | null>;
  getDailyArchive(): Promise<DailyArchiveDay[]>;
  getCategoryStats(): Promise<Array<{ slug: string; count: number; topEntry: RankedListingView | null }>>;
  searchListings(query: string, limit?: number): Promise<RankedListingView[]>;

  incrementClick(listingId: string): Promise<{ clickCount: number } | null>;
  getTotalRevenueCents(): Promise<number>;
  getTotalProducts(): Promise<number>;
  getTodaySummaryStats(): Promise<{ productsAddedToday: number; revenueTodayCents: number }>;
  getVisitorStats(): Promise<VisitorStats>;

  createCheckoutRecord(input: CreateCheckoutRecordInput): Promise<CheckoutRecord>;
  getCheckoutRecord(sessionId: string): Promise<CheckoutRecord | null>;
  restoreCheckoutRecord?(record: CheckoutRecord): Promise<void>;
  completeCheckoutSession(sessionId: string): Promise<CompleteCheckoutResult | null>;
  cancelCheckoutSession(sessionId: string): Promise<CheckoutRecord | null>;

  // Future moderation hooks
  updateListingCategory(listingId: string, categorySlug: string): Promise<RankingEntry | null>;
  deleteListing(listingId: string): Promise<boolean>;
}
