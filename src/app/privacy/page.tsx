import type { Metadata } from "next";
import { appName } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy policy" };

const sections = [
  {
    h: "What we collect",
    p: "When you sign in we store your Telegram id, display name and username. When a visitor opens a short link we store an HMAC hash of their IP address, an anonymous visitor identifier, and a hash of the user agent string. Raw IP addresses are never written to the database.",
  },
  {
    h: "Why we collect it",
    p: "Hashed network identifiers let us enforce per-visitor and per-IP daily limits and block repeat and fraudulent views without keeping personal network identifiers. View records are also the basis for publisher earnings.",
  },
  {
    h: "Ads",
    p: "Ad pages load tags from our ad network partner. The partner processes data on those pages under its own privacy policy, which we link from the ad page. Ad tags never load on dashboard, login, admin, or legal pages.",
  },
  {
    h: "Payouts",
    p: "To pay a withdrawal we store the UPI id you submit and the payout amounts. Withdrawal history stays visible in your dashboard.",
  },
  {
    h: "Retention and access",
    p: `View and abuse-report records are retained while needed for fraud review and legal defence. You may request deletion of your account data by writing to the support inbox; legal retention duties may delay removal. ${appName} does not sell personal data.`,
  },
] as const;

export default function PrivacyPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Privacy policy</h1>
      {sections.map((s) => (
        <section key={s.h} className="mt-8">
          <h2 className="text-lg font-medium">{s.h}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{s.p}</p>
        </section>
      ))}
    </article>
  );
}
