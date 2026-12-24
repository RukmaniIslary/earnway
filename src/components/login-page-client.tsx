"use client";

/**
 * LoginPageClient
 *
 * Detects whether the page is loading inside Telegram Mini App.
 * - Inside Telegram: shows only a loading spinner, auto-authenticates
 *   with initData, then redirects. The widget never appears.
 * - Outside Telegram: shows the normal Telegram Login Widget.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TelegramLoginButton } from "@/components/telegram-login-button";
import { formatUsd } from "@/lib/money";
import { appName, defaultRates } from "@/lib/site";

type Props = { botUsername: string };

export function LoginPageClient({ botUsername }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<"detecting" | "miniapp" | "widget">("detecting");
  const [error, setError] = useState("");

  useEffect(() => {
    const twa = window.Telegram?.WebApp;

    if (twa && twa.initData) {
      // Inside Telegram Mini App — auto-login immediately
      setMode("miniapp");
      twa.ready();
      twa.expand();

      void (async () => {
        try {
          const res  = await fetch("/api/auth/miniapp", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ initData: twa.initData }),
          });
          const data = (await res.json()) as {
            ok: boolean;
            redirectTo?: string;
            message?: string;
          };

          if (data.ok && data.redirectTo) {
            router.replace(data.redirectTo);
          } else {
            // Auth failed — fall back to widget
            setError(data.message ?? "Auto sign-in failed.");
            setMode("widget");
          }
        } catch {
          setMode("widget");
        }
      })();
    } else {
      // Normal browser — show the widget
      setMode("widget");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Loading state — shown inside Telegram while auth runs
  if (mode === "detecting" || mode === "miniapp") {
    return (
      <div className="surface-tint flex min-h-[100dvh] items-center justify-center">
        <div className="flex flex-col items-center gap-4 p-8 text-center">
          <div className="size-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm font-medium">{appName}</p>
          <p className="text-xs text-muted-foreground">Signing you in</p>
          {error ? (
            <p className="text-xs text-destructive">{error}</p>
          ) : null}
        </div>
      </div>
    );
  }

  // Normal browser — show the full login card with widget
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

          <div className="mt-6">
            {botUsername ? (
              <TelegramLoginButton botUsername={botUsername} />
            ) : (
              <p className="rounded-md border bg-muted/40 p-3 text-center text-sm text-muted-foreground">
                Set <code>NEXT_PUBLIC_TELEGRAM_BOT_USERNAME</code> to enable sign-in.
              </p>
            )}
          </div>

          <div className="mt-6 grid gap-3">
            <div className="rounded-xl border bg-muted/40 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Plan 1: Standard</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">1 ad display</p>
                  <p className="text-xs text-muted-foreground">5 views per visitor per day</p>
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
                  <p className="mt-0.5 text-xs text-muted-foreground">2 ad displays</p>
                  <p className="text-xs text-muted-foreground">4 views per visitor per day</p>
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
