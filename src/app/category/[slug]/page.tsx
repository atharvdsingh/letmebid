import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LeaderboardBoard } from "@/components/leaderboard-board";
import { getCategoryBySlug, siteConfig } from "@/config/site.config";
import { getLeaderboardRepository } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) notFound();

  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page || "1") || 1);
  const repo = getLeaderboardRepository();
  const initialData = await repo.getRankingPage({
    board: "all-time",
    categorySlug: category.slug,
    page,
    pageSize: siteConfig.board.pageSize,
  });

  return (
    <Suspense>
      <LeaderboardBoard
        initialData={initialData}
        board="all-time"
        selectedCategorySlug={category.slug}
      />
    </Suspense>
  );
}
