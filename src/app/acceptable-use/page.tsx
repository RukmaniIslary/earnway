import type { Metadata } from "next";

export const metadata: Metadata = { title: "Acceptable use" };

const sections = [
  {
    h: "Blocked destinations",
    p: "Phishing, malware distribution, adult content, and any destination flagged by Google Safe Browsing. Links to such destinations are refused at creation and removed when detected later.",
  },
  {
    h: "Blocked traffic practices",
    p: "Botnets, click farms, forced or incentivized traffic, pop-under networks, auto-downloads, misleading download buttons, and any scheme that manufactures counted views.",
  },
  {
    h: "Ad interaction rules",
    p: "Never ask, hint, or reward anyone to click an ad, and never make continuing to the destination depend on an ad click. The Continue button works regardless of ad delivery.",
  },
  {
    h: "Reporting",
    p: "Anyone can report a link from the report page without an account. Reports are reviewed by the admin and can result in link removal, earning reversal, or account bans.",
  },
  {
    h: "Consequences",
    p: "Violating links are disabled. Earnings tied to violating traffic are voided before withdrawal. Repeat or severe violations end the account.",
  },
] as const;

export default function AcceptableUsePage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">
        Acceptable use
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
