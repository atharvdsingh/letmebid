import { MockLeaderboardRepository } from "./mock-repository";
import type { LeaderboardRepository } from "./types";

let cachedPersistentRepository: LeaderboardRepository | null = null;

/**
 * Factory returning the active database repository.
 * Currently defaults to `MockLeaderboardRepository` (`DATABASE_PROVIDER=mock`).
 * Returning a fresh `MockLeaderboardRepository` instance per request ensures
 * isolated request-scoped cookie hydration across Vercel Serverless Functions.
 */
export function getLeaderboardRepository(): LeaderboardRepository {
  const provider = (process.env.DATABASE_PROVIDER || "mock").toLowerCase();
  switch (provider) {
    case "mock":
      return new MockLeaderboardRepository();
    default:
      if (cachedPersistentRepository) return cachedPersistentRepository;
      throw new Error(
        `Unsupported DATABASE_PROVIDER="${provider}". Implement a matching LeaderboardRepository adapter in src/lib/db/.`
      );
  }
}
