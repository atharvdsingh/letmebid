import { MockLeaderboardRepository } from "./mock-repository";
import type { LeaderboardRepository } from "./types";

let cachedRepository: LeaderboardRepository | null = null;

/**
 * Factory returning the active database repository.
 * Currently defaults to `MockLeaderboardRepository` (`DATABASE_PROVIDER=mock`).
 * To connect Postgres / Drizzle / Prisma / Supabase later, implement
 * `LeaderboardRepository` and instantiate it here when `DATABASE_PROVIDER=postgres`.
 */
export function getLeaderboardRepository(): LeaderboardRepository {
  if (cachedRepository) return cachedRepository;

  const provider = (process.env.DATABASE_PROVIDER || "mock").toLowerCase();
  switch (provider) {
    case "mock":
      cachedRepository = new MockLeaderboardRepository();
      return cachedRepository;
    default:
      throw new Error(
        `Unsupported DATABASE_PROVIDER="${provider}". Implement a matching LeaderboardRepository adapter in src/lib/db/.`
      );
  }
}
