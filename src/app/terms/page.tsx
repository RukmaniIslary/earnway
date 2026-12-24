import type { Metadata } from "next";
import { appName } from "@/lib/site";

export const metadata: Metadata = { title: "Terms of service" };

const sections = [
  {
    h: "The service",
    p: `${appName} shortens URLs and inserts an ad page between the short link and the destination. Publishers receive a share of the ad revenue the service records for counted views.`,
  },
  {
    h: "Accounts",
    p: "Accounts are created through Telegram login. One person may hold one account. You are responsible for the links you create and for keeping your Telegram account secure.",
  },
  {
    h: "Earnings and payouts",
    p: "Published rates are estimates. Earnings are calculated from recorded ad revenue and are held for review before they can be withdrawn. Withdrawals are paid by UPI once the balance meets the minimum, at the USD to INR rate set by the admin. Fraudulent traffic voids the associated earnings.",
  },
  {
    h: "Prohibited use",
    p: "The acceptable use page lists prohibited destinations and traffic practices. We may disable links, suspend payouts, or ban accounts that breach it.",
  },
  {
    h: "Availability",
    p: "The service is provided as is. We may change features, rates, or limits. Material changes to payout terms will be announced on this page.",
  },
  {
    h: "Termination",
    p: "You may stop using the service at any time. We may suspend or terminate accounts for abuse, non-compliance, or unpaid fraudulent earnings.",
  },
] as const;

export default function TermsPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">
        Terms of service
      </h1>
      {sections.map((s) => (
        <section key={s.h} className="mt-8">
          <h2 className="text-lg font-medium">{s.h}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{s.p}</p>
        </section>
      ))}
    </article>
  );
}
