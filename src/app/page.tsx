import { Suspense } from "react";
import { LeaderboardBoard } from "@/components/leaderboard-board";
import { siteConfig } from "@/config/site.config";
import { getLeaderboardRepository } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page || "1") || 1);
  const repo = getLeaderboardRepository();
  const initialData = await repo.getRankingPage({
    board: "all-time",
    page,
    pageSize: siteConfig.board.pageSize,
  });

  return (
    <Suspense>
      <LeaderboardBoard initialData={initialData} board="all-time" />
    </Suspense>
  );
}
