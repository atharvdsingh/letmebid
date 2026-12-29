export interface CategoryConfig {
  slug: string;
  name: string;
  shortName: string;
  sortOrder: number;
}

export interface NavLinkConfig {
  label: string;
  href: string;
  external?: boolean;
}

/**
 * Central site configuration.
 * Edit values here (or override via NEXT_PUBLIC_* env vars) to customize
 * branding, creator attribution, legal copy, pricing rules, categories, and feature toggles.
 */
export const siteConfig = {
  brand: {
    name: process.env.NEXT_PUBLIC_SITE_NAME || "RankBid",
    domain: process.env.NEXT_PUBLIC_SITE_DOMAIN || "rankbid.app",
    url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    tagline: "Claim a rank on the public leaderboard",
    description:
      "No ads, no API keys, no revenue sharing. Claim a rank on the public leaderboard and take #1.",
    keywords: [
      "leaderboard",
      "pay to rank",
      "product leaderboard",
      "claim a rank",
      "startup ranking",
    ],
    utmSource: process.env.NEXT_PUBLIC_UTM_SOURCE || "rankbid",
    launchDateIso: "2026-08-19T21:08:00.000Z",
    dailyArchiveStartDate: "2026-08-21",
  },
  creator: {
    name: "Your Name",
    handle: "@yourhandle",
    url: "https://x.com/yourhandle",
    poweredByName: "Next.js & Vercel",
    poweredByUrl: "https://nextjs.org",
    contactEmail: "contact@rankbid.app",
    imprint: {
      legalEntity: "Your Company / Name",
      street: "123 Example Street",
      cityCountry: "10115 Berlin, Germany",
      vatId: "Optional VAT / Registration ID",
    },
  },
  navigation: {
    headerLinks: [
      { label: "Daily", href: "/daily" },
      { label: "Categories", href: "/categories" },
      { label: "About", href: "/about" },
    ] satisfies NavLinkConfig[],
    footerLinks: [
      { label: "Rules", href: "/rules" },
      { label: "FAQ", href: "/faq" },
      { label: "Terms", href: "/terms" },
      { label: "Privacy", href: "/privacy" },
      { label: "Imprint", href: "/impressum" },
    ] satisfies NavLinkConfig[],
    promoBanner: {
      enabled: false,
      prefix: "Want extra visibility?",
      ctaLabel: "Check out our featured partner →",
      href: "https://example.com",
    },
  },
  pricing: {
    currency: "USD",
    currencySymbol: "$",
    minimumBidCents: 1000, // $10
    maximumBidCents: 99999900, // $999,999
    firstPlaceStepCents: 500, // +$5 to take #1
    incrementStepCents: 100, // $1 increments
    checkoutEnabled: true,
    checkoutPausedMessage:
      "Checkout is paused right now. We'll be back up shortly.",
    recentBidHighlightWindowMs: 15 * 60 * 1000,
    takeoverEnabled: false,
    takeoverDurationHours: 3,
    takeoverMultiplier: 2,
  },
  board: {
    pageSize: 50,
    topMilestoneRank: 20,
    todaySidebarLimit: 10,
    todaySidebarMobileLimit: 3,
    latestActivityLimit: 5,
    statsRefetchIntervalMs: 15_000,
  },
  features: {
    showLiveVisitors: true,
    showSearch: true,
    showThemeToggle: true,
    showFooterStats: true,
    showTodaySidebar: true,
    showLatestActivity: true,
    showConsentBanner: false,
    fetchLiveMetadata: true,
  },
  moderation: {
    blockedChatDomains: [
      "t.me",
      "telegram.me",
      "telegram.dog",
      "telegram.space",
      "wa.me",
      "chat.whatsapp.com",
      "api.whatsapp.com",
      "discord.gg",
      "m.me",
      "signal.me",
    ],
    pathKeyedPlatforms: [
      "apps.apple.com",
      "apps.microsoft.com",
      "apps.shopify.com",
      "chrome.google.com",
      "chromewebstore.google.com",
      "github.com",
      "itunes.apple.com",
      "marketplace.visualstudio.com",
      "play.google.com",
    ],
    reservedXHandles: [
      "home",
      "explore",
      "notifications",
      "messages",
      "i",
      "intent",
      "search",
      "settings",
      "compose",
      "login",
      "signup",
      "tos",
      "privacy",
    ],
  },
  fallbackCategorySlug: "other",
  categories: [
    { slug: "ai-agents-infrastructure", name: "AI Agents & Infrastructure", shortName: "Agents", sortOrder: 1 },
    { slug: "seo-ai-visibility", name: "SEO & AI Visibility", shortName: "SEO", sortOrder: 2 },
    { slug: "marketing-advertising", name: "Marketing & Advertising", shortName: "Marketing", sortOrder: 3 },
    { slug: "analytics", name: "Analytics", shortName: "Analytics", sortOrder: 4 },
    { slug: "crypto-web3-investing", name: "Crypto, Web3 & Investing", shortName: "Crypto", sortOrder: 5 },
    { slug: "developer-tools", name: "Developer Tools", shortName: "Developer", sortOrder: 6 },
    { slug: "business-finance-legal", name: "Business, Finance & Legal", shortName: "Business", sortOrder: 7 },
    { slug: "security-privacy-compliance", name: "Security, Privacy & Compliance", shortName: "Security", sortOrder: 8 },
    { slug: "health-fitness-wellness", name: "Health, Fitness & Wellness", shortName: "Health", sortOrder: 9 },
    { slug: "social-media-creator-tools", name: "Social Media & Creator Tools", shortName: "Social", sortOrder: 10 },
    { slug: "leaderboards-attention", name: "Leaderboards & Attention Markets", shortName: "Leaderboards", sortOrder: 11 },
    { slug: "hiring-jobs-careers", name: "Hiring, Jobs & Careers", shortName: "Hiring", sortOrder: 12 },
    { slug: "education-learning", name: "Education & Learning", shortName: "Education", sortOrder: 13 },
    { slug: "agencies-studios-services", name: "Agencies, Studios & Services", shortName: "Agencies", sortOrder: 14 },
    { slug: "ecommerce-retail", name: "Ecommerce & Retail", shortName: "Ecommerce", sortOrder: 15 },
    { slug: "domains-web-assets", name: "Domains & Web Assets", shortName: "Domains", sortOrder: 16 },
    { slug: "games-entertainment", name: "Games & Entertainment", shortName: "Games", sortOrder: 17 },
    { slug: "people-profiles", name: "People & Profiles", shortName: "People", sortOrder: 18 },
    { slug: "productivity-personal-tools", name: "Productivity & Personal Tools", shortName: "Productivity", sortOrder: 19 },
    { slug: "product-management", name: "Product Management", shortName: "Product Management", sortOrder: 20 },
    { slug: "design-creative", name: "Design & Creative", shortName: "Design", sortOrder: 21 },
    { slug: "writing-content", name: "Writing & Content", shortName: "Writing", sortOrder: 22 },
    { slug: "directories-launch-discovery", name: "Directories, Launch & Discovery", shortName: "Directories", sortOrder: 23 },
    { slug: "ai-media-generation", name: "AI Media Generation", shortName: "AI Media", sortOrder: 24 },
    { slug: "audio-voice-podcasting", name: "Audio, Voice & Podcasting", shortName: "Audio", sortOrder: 25 },
    { slug: "sales-lead-generation", name: "Sales & Lead Generation", shortName: "Sales", sortOrder: 26 },
    { slug: "travel-local-lifestyle", name: "Travel, Local & Lifestyle", shortName: "Travel", sortOrder: 27 },
    { slug: "real-estate-property", name: "Real Estate & Property", shortName: "Real Estate", sortOrder: 28 },
    { slug: "media-news", name: "Media & News", shortName: "News", sortOrder: 29 },
    { slug: "other", name: "Other", shortName: "Other", sortOrder: 30 },
  ] satisfies CategoryConfig[],
} as const;

export function getCategoryBySlug(slug: string | null | undefined): CategoryConfig | null {
  if (!slug) return null;
  return siteConfig.categories.find((c) => c.slug === slug) ?? null;
}

export function getCategoryOrFallback(slug: string | null | undefined): CategoryConfig {
  return (
    getCategoryBySlug(slug) ??
    siteConfig.categories.find((c) => c.slug === siteConfig.fallbackCategorySlug)!
  );
}
