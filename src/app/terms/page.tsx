import type { Metadata } from "next";
import { siteConfig } from "@/config/site.config";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `Terms of Service for ${siteConfig.brand.name}.`,
};

export default function TermsPage() {
  return (
    <article className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 text-sm leading-relaxed text-muted-foreground sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-foreground">
        Terms of Service
      </h1>
      <p>
        By submitting a listing or completing checkout on{" "}
        <strong className="text-foreground">{siteConfig.brand.name}</strong> (
        {siteConfig.brand.domain}), you agree to these terms and the{" "}
        <a href="/rules" className="underline underline-offset-4 hover:text-foreground">
          board rules
        </a>
        .
      </p>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">1. Ranking &amp; Payments</h2>
        <p>
          Ranks are assigned when payment settles, based on total confirmed spend at that moment.
          All completed payments are final and non-refundable, including if another participant
          subsequently outbids your listing.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">2. Acceptable Listings</h2>
        <p>
          You must own or be authorized to promote the submitted website or @handle. Chat invite
          links, malware, deceptive redirects, and adult/NSFW content are prohibited and may be
          removed without refund.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">3. Contact</h2>
        <p>
          Operated by {siteConfig.creator.imprint.legalEntity}. Questions:{" "}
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
