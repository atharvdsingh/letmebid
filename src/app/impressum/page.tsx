import type { Metadata } from "next";
import { siteConfig } from "@/config/site.config";

export const metadata: Metadata = {
  title: "Imprint",
  description: `Imprint and operator details for ${siteConfig.brand.name}.`,
};

export default function ImpressumPage() {
  const { imprint } = siteConfig.creator;

  return (
    <article className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 text-sm leading-relaxed text-muted-foreground sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-foreground">Imprint</h1>
      <div className="rounded-2xl border border-border bg-card p-6 space-y-2">
        <p className="font-semibold text-foreground">{siteConfig.brand.name}</p>
        <p>{imprint.legalEntity}</p>
        <p>{imprint.street}</p>
        <p>{imprint.cityCountry}</p>
        {imprint.vatId ? <p>ID: {imprint.vatId}</p> : null}
        <p className="pt-2">
          Email:{" "}
          <a
            href={`mailto:${siteConfig.creator.contactEmail}`}
            className="underline underline-offset-4 hover:text-foreground"
          >
            {siteConfig.creator.contactEmail}
          </a>
        </p>
      </div>
    </article>
  );
}
