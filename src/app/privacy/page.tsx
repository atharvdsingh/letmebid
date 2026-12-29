import type { Metadata } from "next";
import { siteConfig } from "@/config/site.config";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `Privacy Policy for ${siteConfig.brand.name}.`,
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 text-sm leading-relaxed text-muted-foreground sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-foreground">
        Privacy Policy
      </h1>
      <p>
        This privacy policy describes how{" "}
        <strong className="text-foreground">{siteConfig.brand.name}</strong> handles listing data
        and basic usage metrics.
      </p>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">1. Public Listing Data</h2>
        <p>
          Submitted product URLs, @handles, titles, descriptions, categories, bid amounts, and
          outbound click counts are displayed publicly on the leaderboard.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">2. Payment Processing</h2>
        <p>
          Card and payment details are handled exclusively by your configured payment provider
          (currently running in simulated test mode). {siteConfig.brand.name} does not store raw
          card details.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">3. Contact</h2>
        <p>
          Privacy requests can be sent to{" "}
          <a
            href={`mailto:${siteConfig.creator.contactEmail}`}
            className="underline underline-offset-4 hover:text-foreground"
          >
            {siteConfig.creator.contactEmail}
          </a>
          .
        </p>
      </section>
    </article>
  );
}
