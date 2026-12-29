"use client";

import { ArrowUpRight } from "lucide-react";
import { useState } from "react";

export function ProductVisitButton({
  listingId,
  href,
  initialClicks,
}: {
  listingId: string;
  href: string;
  initialClicks: number;
}) {
  const [clicks, setClicks] = useState(initialClicks);

  function handleClick() {
    setClicks((c) => c + 1);
    void fetch("/api/clicks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rankingEntryId: listingId }),
      keepalive: true,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { clickCount?: number } | null) => {
        if (data && typeof data.clickCount === "number") {
          setClicks(data.clickCount);
        }
      })
      .catch(() => {});
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
      >
        <span>Visit website</span>
        <ArrowUpRight className="size-4" />
      </a>
      <span className="font-mono text-xs text-muted-foreground tabular-nums">
        {clicks.toLocaleString("en-US")} {clicks === 1 ? "click" : "clicks"}
      </span>
    </div>
  );
}
