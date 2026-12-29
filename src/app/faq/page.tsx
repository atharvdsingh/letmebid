import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site.config";
import { formatUsd } from "@/lib/domain/pricing";

export const metadata: Metadata = {
  title: "FAQ",
  description: `Frequently asked questions about ${siteConfig.brand.name}.`,
};

export default function FaqPage() {
  const minBid = formatUsd(siteConfig.pricing.minimumBidCents);
  const maxBid = formatUsd(siteConfig.pricing.maximumBidCents);
  const stepOne = formatUsd(siteConfig.pricing.firstPlaceStepCents);
  const stepNext = formatUsd(siteConfig.pricing.incrementStepCents);

  const faqs = [
    {
      q: `What is ${siteConfig.brand.name}?`,
      a: `${siteConfig.brand.name} is a public leaderboard where rank equals total spend. Submit a website or @handle, choose a category, and claim your position.`,
    },
    {
      q: "How much does it cost to rank?",
      a: `New listings start at ${minBid} (up to ${maxBid} in ${stepNext} increments). Claiming #1 costs at least ${stepOne} more than the current #1. Raising an existing listing only charges the difference.`,
    },
    {
      q: "What is the difference between All-time, Today, and Daily?",
      a: "One confirmed payment counts across All-time, Today (midnight-to-midnight UTC), and the Daily UTC archive.",
    },
    {
      q: "How are ties handled?",
      a: "Equal amounts stay in the order they were placed — earlier listings keep the higher rank until outbid.",
    },
    {
      q: "How do payments work right now?",
      a: `Payments run through a modular provider adapter (currently in simulated test mode so you can test claiming and outbidding without spending real money; Stripe or Dodo Payments can be enabled in configuration).`,
    },
    {
      q: "Who can I contact for category changes or takedowns?",
      a: `Reach out at ${siteConfig.creator.contactEmail} or ${siteConfig.creator.handle}.`,
    },
  ];

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">FAQ</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        See the{" "}
        <Link href="/rules" className="underline underline-offset-4 hover:text-foreground">
          rules
        </Link>{" "}
        and{" "}
        <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">
          terms
        </Link>{" "}
        for canonical policy details.
      </p>

      <div className="mt-8 space-y-4">
        {faqs.map((item) => (
          <section
            key={item.q}
            className="rounded-2xl border border-border bg-card p-5"
          >
            <h2 className="text-base font-semibold">{item.q}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {item.a}
            </p>
          </section>
        ))}
      </div>
    </article>
  );
}
