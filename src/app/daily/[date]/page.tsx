import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LeaderboardBoard } from "@/components/leaderboard-board";
import { siteConfig } from "@/config/site.config";
import { getLeaderboardRepository } from "@/lib/db";
import { isValidUtcDateKey } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DailyDatePage({
  params,
  searchParams,
}: {
  params: Promise<{ date: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { date } = await params;
  if (!isValidUtcDateKey(date)) {
    notFound();
  }

  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page || "1") || 1);
  const repo = getLeaderboardRepository();
  const initialData = await repo.getRankingPage({
    board: "daily",
    dateKey: date,
    page,
    pageSize: siteConfig.board.pageSize,
  });

  return (
    <Suspense>
      <LeaderboardBoard initialData={initialData} board="daily" dateKey={date} />
    </Suspense>
  );
}
