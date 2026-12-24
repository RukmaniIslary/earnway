export const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "Earnway";

export const supportEmail = process.env.SUPPORT_EMAIL ?? "support@example.com";

export const telegramBotUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "";

export const publicNav = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/rates", label: "Rates" },
  { href: "/faq", label: "FAQ" },
  { href: "/report", label: "Report a link" },
  { href: "/contact", label: "Contact" },
] as const;

export const legalNav = [
  { href: "/terms", label: "Terms of service" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/acceptable-use", label: "Acceptable use" },
] as const;

/**
 * Fallback values used before the admin settings row exists or when the
 * database cannot be reached. Every figure shown to users is an estimate.
 */
export const defaultRates = {
  standardCpmEstimateUsd: 1.2,
  proCpmEstimateUsd: 2.4,
  standardRevenueShare: 0.7,
  proRevenueShare: 0.75,
  minWithdrawUsd: 5,
  usdInrRate: 83,
  holdDays: 3,
} as const;
