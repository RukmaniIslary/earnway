import { ArrowRight, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatUsd } from "@/lib/money";
import { appName, defaultRates } from "@/lib/site";

const plans = [
  {
    name: "Standard",
    adPages: 1,
    cpm: defaultRates.standardCpmEstimateUsd,
    viewsPerDay: 5,
    share: defaultRates.standardRevenueShare,
    highlight: false,
    features: [
      "1 ad page per redirect",
      `Up to ${defaultRates.standardRevenueShare * 100}% revenue share`,
      "5 counted views per visitor per day",
      "Dashboard stats and CPM chart",
    ],
  },
  {
    name: "Pro",
    adPages: 2,
    cpm: defaultRates.proCpmEstimateUsd,
    viewsPerDay: 4,
    share: defaultRates.proRevenueShare,
    features: [
      "2 ad pages per redirect",
      `Up to ${defaultRates.proRevenueShare * 100}% revenue share`,
      "4 counted views per visitor per day",
      "Dashboard stats and CPM chart",
    ],
    highlight: true,
  },
] as const;

const steps = [
  { n: "01", title: "Create a link", body: "Paste a destination URL, pick a plan, and get a short link in seconds." },
  { n: "02", title: "Share it anywhere", body: "Post the link in Telegram, social media, or wherever your audience is." },
  { n: "03", title: "Visitors see a quick ad page", body: "A clearly labelled ad plays, the visitor waits the countdown, then continues." },
  { n: "04", title: "Views count, earnings accumulate", body: "Only completed countdowns count. Balance builds daily from recorded ad revenue." },
  { n: "05", title: "Withdraw by UPI", body: "Request a payout once your balance clears the minimum. Paid in INR by UPI." },
] as const;

export default function HomePage() {
  return (
    <div>
      {/* Hero — card on tinted surface */}
      <section className="surface-tint min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-sm">
          {/* Main card */}
          <div className="rounded-2xl border bg-card p-8 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-widest text-primary">
              Paid link shortening
            </p>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight">
              Welcome to {appName}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Shorten links, earn from every counted view, withdraw by UPI.
            </p>

            <Button
              size="lg"
              className="mt-6 w-full"
              render={<Link href="/login" />}
            >
              Start earning
              <ArrowRight className="ml-1 size-4" />
            </Button>

            {/* Plan cards */}
            <div className="mt-6 grid gap-3">
              {plans.map((plan) => (
                <div
                  key={plan.name}
                  className={
                    "rounded-xl border p-4 " +
                    (plan.highlight
                      ? "border-primary/40 bg-primary/5"
                      : "bg-muted/40")
                  }
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">
                        Plan {plan.adPages}: {plan.name}
                      </p>
                      <ul className="mt-1 space-y-0.5">
                        <li className="text-xs text-muted-foreground">
                          {plan.adPages} ad {plan.adPages === 1 ? "display" : "displays"}
                        </li>
                        <li className="text-xs text-muted-foreground">
                          {plan.viewsPerDay} views per visitor per day
                        </li>
                      </ul>
                    </div>
                    <span className="text-sm font-semibold text-primary tabular-nums">
                      {formatUsd(plan.cpm)} CPM*
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-3 text-center text-xs text-muted-foreground">
              * Estimated. Actual earnings depend on recorded ad revenue.
            </p>
          </div>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            Minimum withdrawal {formatUsd(defaultRates.minWithdrawUsd)} via UPI.{" "}
            <Link href="/how-it-works" className="underline">
              How it works
            </Link>
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t">
        <div className="mx-auto w-full max-w-3xl px-4 py-16">
          <h2 className="text-xl font-semibold tracking-tight">
            Five steps from link to payout
          </h2>
          <ol className="mt-8 space-y-6">
            {steps.map((step) => (
              <li key={step.n} className="flex gap-4">
                <span className="mt-0.5 w-8 shrink-0 text-xs font-semibold tabular-nums text-primary">
                  {step.n}
                </span>
                <div>
                  <p className="font-medium text-sm">{step.title}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-t surface-tint">
        <div className="mx-auto grid w-full max-w-3xl gap-4 px-4 py-10 sm:grid-cols-3">
          {[
            "Every destination checked against Google Safe Browsing",
            "Hashed IPs only — raw addresses never stored",
            "Earnings held for review before withdrawal is allowed",
          ].map((line) => (
            <div key={line} className="flex gap-3">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="text-sm text-muted-foreground">{line}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
