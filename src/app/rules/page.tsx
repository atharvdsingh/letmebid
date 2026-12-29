import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site.config";
import { formatUsd } from "@/lib/domain/pricing";

export const metadata: Metadata = {
  title: "Rules",
  description: `How ranking and listings work on ${siteConfig.brand.name}.`,
};

export default function RulesPage() {
  const minBid = formatUsd(siteConfig.pricing.minimumBidCents);
  const maxBid = formatUsd(siteConfig.pricing.maximumBidCents);
  const stepOne = formatUsd(siteConfig.pricing.firstPlaceStepCents);
  const stepNext = formatUsd(siteConfig.pricing.incrementStepCents);

  return (
    <article className="mx-auto w-full max-w-3xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Rules</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {siteConfig.brand.name} is a public leaderboard. Rank is determined strictly by payment.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">The boards</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>
            <Link href="/" className="font-medium text-foreground underline underline-offset-4">
              All-time
            </Link>{" "}
            ranks everything ever paid for a listing and does not expire.
          </li>
          <li>
            <Link href="/today" className="font-medium text-foreground underline underline-offset-4">
              Today
            </Link>{" "}
            tracks spend since midnight UTC and resets every UTC day.
          </li>
          <li>
            <Link href="/daily" className="font-medium text-foreground underline underline-offset-4">
              Daily
            </Link>{" "}
            archives each UTC calendar day so past days remain inspectable.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">How ranking works</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>
            New listings use whole {siteConfig.pricing.currency} amounts from{" "}
            <strong className="text-foreground">{minBid}</strong> minimum up to{" "}
            <strong className="text-foreground">{maxBid}</strong> maximum, in{" "}
            <strong className="text-foreground">{stepNext}</strong> steps.
          </li>
          <li>
            Taking #1 requires at least <strong className="text-foreground">{stepOne}</strong> more
            than the current #1. Equal amounts stay in chronological order — the older listing keeps
            the higher rank.
          </li>
          <li>
            Already listed? Submit the same URL or @handle to raise your total by at least{" "}
            <strong className="text-foreground">{stepNext}</strong>; checkout only charges the
            difference.
          </li>
          <li>
            Platform URLs (App Store, Play Store, GitHub, etc.) are keyed by their path so
            individual apps stay distinct. Tracking query parameters are stripped.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">What you can list</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>A product website or X @handle that you own or represent.</li>
          <li>Chat and invite links (Telegram, WhatsApp, Discord, Signal, etc.) are blocked.</li>
          <li>Adult/NSFW platforms and deceptive redirects are not permitted.</li>
          <li>Query parameters are stripped from listing URLs.</li>
        </ul>
      </section>
    </article>
  );
}
