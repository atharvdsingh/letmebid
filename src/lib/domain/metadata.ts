import { siteConfig } from "@/config/site.config";
import type { ResolvedIdentity } from "./identity";

export interface FetchedListingMetadata {
  title: string;
  description: string;
  iconUrl: string | null;
}

const META_TIMEOUT_MS = 4000;
const MAX_HTML_BYTES = 180_000;

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTagContent(html: string, pattern: RegExp): string | null {
  const match = html.match(pattern);
  if (!match?.[1]) return null;
  const cleaned = decodeHtmlEntities(match[1]);
  return cleaned.length > 0 ? cleaned : null;
}

function extractMetaContent(html: string, attrName: string, attrValue: string): string | null {
  const escaped = attrValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+${attrName}=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+${attrName}=["']${escaped}["']`, "i"),
  ];
  for (const re of patterns) {
    const found = extractTagContent(html, re);
    if (found) return found;
  }
  return null;
}

function extractIconHref(html: string, baseUrl: string): string | null {
  const match =
    html.match(/<link[^>]+rel=["'](?:apple-touch-icon|icon|shortcut icon)["'][^>]+href=["']([^"']+)["']/i) ??
    html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["'](?:apple-touch-icon|icon|shortcut icon)["']/i);
  if (!match?.[1]) return null;
  try {
    const resolved = new URL(match[1], baseUrl);
    if (resolved.protocol === "http:" || resolved.protocol === "https:") {
      return resolved.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Fetches title, description, and icon hint for a normalized listing URL
 * when `siteConfig.features.fetchLiveMetadata` is enabled, falling back safely.
 */
export async function fetchListingMetadata(
  identity: ResolvedIdentity,
  overrides?: { title?: string; description?: string }
): Promise<FetchedListingMetadata> {
  const fallback: FetchedListingMetadata = {
    title: overrides?.title?.trim() || identity.defaultTitle,
    description: overrides?.description?.trim() || "",
    iconUrl: identity.iconHintUrl,
  };

  if (!siteConfig.features.fetchLiveMetadata || identity.identityType === "x-profile") {
    return fallback;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), META_TIMEOUT_MS);
    const res = await fetch(identity.sourceUrl, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": `${siteConfig.brand.name}Bot/1.0 (+${siteConfig.brand.url})`,
        Accept: "text/html,application/xhtml+xml",
      },
    });
    clearTimeout(timer);

    if (!res.ok) return fallback;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
      return fallback;
    }

    const html = (await res.text()).slice(0, MAX_HTML_BYTES);
    const title =
      overrides?.title?.trim() ||
      extractMetaContent(html, "property", "og:title") ||
      extractMetaContent(html, "name", "twitter:title") ||
      extractTagContent(html, /<title[^>]*>([\s\S]*?)<\/title>/i) ||
      identity.defaultTitle;

    const description =
      overrides?.description?.trim() ||
      extractMetaContent(html, "name", "description") ||
      extractMetaContent(html, "property", "og:description") ||
      extractMetaContent(html, "name", "twitter:description") ||
      "";

    const pageIcon = extractIconHref(html, res.url || identity.sourceUrl);

    return {
      title: title.slice(0, 140),
      description: description.slice(0, 280),
      iconUrl: pageIcon || identity.iconHintUrl,
    };
  } catch {
    return fallback;
  }
}
