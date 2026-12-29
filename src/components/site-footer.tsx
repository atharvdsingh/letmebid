import Link from "next/link";
import { siteConfig } from "@/config/site.config";

export function SiteFooter() {
  const { creator, navigation } = siteConfig;

  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-3 px-4 py-8 text-center text-xs text-muted-foreground sm:px-6">
        <p>
          Built by{" "}
          <a
            href={creator.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-primary"
          >
            {creator.handle}
          </a>
          {creator.poweredByName ? (
            <>
              {" · "}
              Powered by{" "}
              <a
                href={creator.poweredByUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-primary"
              >
                {creator.poweredByName}
              </a>
            </>
          ) : null}
        </p>

        <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          {navigation.footerLinks.map((link, idx) => (
            <span key={link.href} className="inline-flex items-center gap-2">
              {idx > 0 ? <span aria-hidden="true">·</span> : null}
              <Link
                href={link.href}
                className="transition-colors hover:text-foreground hover:underline underline-offset-4"
              >
                {link.label}
              </Link>
            </span>
          ))}
        </nav>

        {navigation.promoBanner.enabled ? (
          <p className="pt-1 text-xs text-muted-foreground">
            {navigation.promoBanner.prefix}{" "}
            <a
              href={navigation.promoBanner.href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary hover:underline underline-offset-4"
            >
              {navigation.promoBanner.ctaLabel}
            </a>
          </p>
        ) : null}
      </div>
    </footer>
  );
}
