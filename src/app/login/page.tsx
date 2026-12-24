import type { Metadata } from "next";
import Link from "next/link";
import { TelegramLoginButton } from "@/components/telegram-login-button";
import { formatUsd } from "@/lib/money";
import { appName, defaultRates, telegramBotUsername } from "@/lib/site";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  const botUsername =
    process.env["NEXT_PUBLIC_TELEGRAM_BOT_USERNAME"] ||
    process.env["TELEGRAM_BOT_USERNAME"] ||
    telegramBotUsername ||
    "";

  return (
    <div className="surface-tint min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="rounded-2xl border bg-card p-8 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-widest text-primary">
            Sign in
          </p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">
            Welcome to {appName}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Monetize your Telegram traffic
          </p>

          {/* Live Telegram Login Widget */}
          <div className="mt-6">
            {botUsername ? (
              <TelegramLoginButton botUsername={botUsername} />
            ) : (
              <p className="rounded-md border bg-muted/40 p-3 text-center text-sm text-muted-foreground">
                Set <code>TELEGRAM_BOT_USERNAME</code> to enable sign-in.
              </p>
            )}
          </div>

          {/* Plan preview */}
          <div className="mt-6 grid gap-3">
            <div className="rounded-xl border bg-muted/40 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Plan 1: Standard</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    1 ad display
                  </p>
                  <p className="text-xs text-muted-foreground">
                    5 views per visitor per day
                  </p>
                </div>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatUsd(defaultRates.standardCpmEstimateUsd)} CPM*
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-primary/40 bg-primary/5 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Plan 2: Pro</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    2 ad displays
                  </p>
                  <p className="text-xs text-muted-foreground">
                    4 views per visitor per day
                  </p>
                </div>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatUsd(defaultRates.proCpmEstimateUsd)} CPM*
                </span>
              </div>
            </div>
          </div>

          <p className="mt-3 text-center text-xs text-muted-foreground">
            * Estimated. Actual earnings depend on recorded ad revenue.
          </p>
        </div>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Minimum withdrawal {formatUsd(defaultRates.minWithdrawUsd)} via UPI.{" "}
          <Link href="/rates" className="underline">
            See all rates
          </Link>
        </p>
      </div>
    </div>
  );
}
