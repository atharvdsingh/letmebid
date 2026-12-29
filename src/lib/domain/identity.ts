import { siteConfig } from "@/config/site.config";
import type { IdentityType } from "./types";

export interface ResolvedIdentity {
  identityType: IdentityType;
  identityKey: string;
  sourceUrl: string;
  displayHost: string;
  slug: string;
  defaultTitle: string;
  iconHintUrl: string | null;
}

const X_HOSTS = new Set(["x.com", "twitter.com", "mobile.twitter.com"]);

function stripWww(hostname: string): string {
  return hostname.replace(/\.$/, "").replace(/^www\./i, "").toLowerCase();
}

function isBlockedDomain(hostname: string): boolean {
  const host = stripWww(hostname);
  return siteConfig.moderation.blockedChatDomains.some(
    (blocked) => host === blocked || host.endsWith(`.${blocked}`)
  );
}

function slugifyPathPart(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "--")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/**
 * Normalizes a pasted website URL or X @handle into a canonical identity key,
 * stripping tracking query parameters and honoring platform path keys (GitHub, App Store, Play Store).
 */
export function resolveListingIdentity(
  rawInput: string
): { ok: true; identity: ResolvedIdentity } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: "Paste a product URL or @handle." };
  }

  // Handle X / Twitter @handle directly
  if (trimmed.startsWith("@")) {
    const handle = trimmed.slice(1).trim().toLowerCase();
    if (!/^[a-z0-9_]{1,15}$/.test(handle)) {
      return { ok: false, error: "Enter a valid X @handle (letters, numbers, underscores)." };
    }
    if ((siteConfig.moderation.reservedXHandles as readonly string[]).includes(handle)) {
      return { ok: false, error: "That X handle path is reserved." };
    }
    return {
      ok: true,
      identity: {
        identityType: "x-profile",
        identityKey: `x:${handle}`,
        sourceUrl: `https://x.com/${handle}`,
        displayHost: `@${handle}`,
        slug: `x--${handle}`,
        defaultTitle: `@${handle} on X`,
        iconHintUrl: `https://unavatar.io/x/${encodeURIComponent(handle)}`,
      },
    };
  }

  const candidateUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(candidateUrl);
  } catch {
    return { ok: false, error: "Enter a valid URL or @handle." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "Only http and https URLs are supported." };
  }

  const host = stripWww(parsed.hostname);
  if (!host || !host.includes(".")) {
    return { ok: false, error: "Enter a valid domain name (e.g. example.com)." };
  }

  if (isBlockedDomain(host)) {
    return { ok: false, error: "Chat and invite links are not allowed." };
  }

  if (host === "localhost" || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    return { ok: false, error: "Use a public domain name." };
  }

  // Normalize X profile URLs into x-profile identities
  if (X_HOSTS.has(host)) {
    const parts = parsed.pathname.split("/").filter(Boolean);
    const maybeHandle = parts[0]?.replace(/^@/, "").toLowerCase();
    if (
      maybeHandle &&
      /^[a-z0-9_]{1,15}$/.test(maybeHandle) &&
      !(siteConfig.moderation.reservedXHandles as readonly string[]).includes(maybeHandle) &&
      parts.length === 1
    ) {
      return {
        ok: true,
        identity: {
          identityType: "x-profile",
          identityKey: `x:${maybeHandle}`,
          sourceUrl: `https://x.com/${maybeHandle}`,
          displayHost: `@${maybeHandle}`,
          slug: `x--${maybeHandle}`,
          defaultTitle: `@${maybeHandle} on X`,
          iconHintUrl: `https://unavatar.io/x/${encodeURIComponent(maybeHandle)}`,
        },
      };
    }
  }

  // Strip all query params and hash (matches outbid.lol rules; keeps Play Store `id` param only)
  const cleanUrl = new URL(`https://${host}${parsed.pathname}`);
  if (host === "play.google.com") {
    const appId = parsed.searchParams.get("id");
    if (appId) cleanUrl.searchParams.set("id", appId);
  }
  const normalizedPathname = cleanUrl.pathname.replace(/\/+$/, "") || "/";
  const isPathKeyed = (siteConfig.moderation.pathKeyedPlatforms as readonly string[]).includes(host);

  let identityKey = `web:${host}`;
  let slug = host.toLowerCase();
  let finalSourceUrl = normalizedPathname === "/" ? `https://${host}/` : cleanUrl.toString();

  if (host === "play.google.com" && cleanUrl.searchParams.get("id")) {
    const pkgId = cleanUrl.searchParams.get("id")!;
    identityKey = `web:${host}:${pkgId.toLowerCase()}`;
    slug = slugifyPathPart(`${host}--${pkgId}`);
    finalSourceUrl = cleanUrl.toString();
  } else if (isPathKeyed && normalizedPathname !== "/") {
    const pathSlug = normalizedPathname.replace(/^\/+/, "");
    identityKey = `web:${host}:${pathSlug.toLowerCase()}`;
    slug = slugifyPathPart(`${host}--${pathSlug}`);
  }

  return {
    ok: true,
    identity: {
      identityType: "website",
      identityKey,
      sourceUrl: finalSourceUrl,
      displayHost: host,
      slug,
      defaultTitle: host,
      iconHintUrl: `/api/favicon?domain=${encodeURIComponent(host)}`,
    },
  };
}

export function buildOutboundUrl(sourceUrl: string): string {
  try {
    const url = new URL(sourceUrl);
    if (siteConfig.brand.utmSource && !url.searchParams.has("utm_source")) {
      url.searchParams.set("utm_source", siteConfig.brand.utmSource);
    }
    return url.toString();
  } catch {
    return sourceUrl;
  }
}
