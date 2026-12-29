import type { Metadata } from "next";
import { Suspense } from "react";
import { LeaderboardBoard } from "@/components/leaderboard-board";
import { siteConfig } from "@/config/site.config";
import { getLeaderboardRepository } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Today's ranking",
  description: "Today's UTC leaderboard — resets every day at midnight UTC.",
};

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page || "1") || 1);
  const repo = getLeaderboardRepository();
  const initialData = await repo.getRankingPage({
    board: "today",
    page,
    pageSize: siteConfig.board.pageSize,
  });

  return (
    <Suspense>
      <LeaderboardBoard initialData={initialData} board="today" />
    </Suspense>
  );
}
