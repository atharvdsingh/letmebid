import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawDomain = (searchParams.get("domain") || "").trim().toLowerCase();
  const domain = rawDomain.replace(/[^a-z0-9.-]/g, "");

  if (domain && domain.includes(".")) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      const upstream = await fetch(
        `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`,
        { signal: controller.signal }
      );
      clearTimeout(timer);

      if (upstream.ok) {
        const buf = await upstream.arrayBuffer();
        const contentType = upstream.headers.get("content-type") || "image/png";
        return new NextResponse(buf, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Cache-Control": "public, max-age=86400, s-maxage=86400",
          },
        });
      }
    } catch {
      // Fall through to deterministic SVG monogram fallback
    }
  }

  const initial = (domain[0] || "?").toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#f6f3ef"/><rect x="1" y="1" width="62" height="62" rx="13" fill="none" stroke="#e6e0da" stroke-width="2"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, sans-serif" font-size="28" font-weight="700" fill="#e57255">${initial}</text></svg>`;

  return new NextResponse(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
