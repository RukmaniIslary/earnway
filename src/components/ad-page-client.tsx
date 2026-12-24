"use client";

/**
 * Ad page client component — Monetag Telegram Mini App SDK.
 *
 * Uses the Monetag TMA SDK (libtl.com/sdk.js) which is designed
 * specifically for Telegram Mini Apps. The SDK is loaded once via
 * next/script. The Continue button is kept far from the ad area.
 *
 * Rules enforced:
 * - Ad SDK loads ONLY on ad pages, never on dashboard/admin/login/legal
 * - Countdown must complete before Continue is active
 * - Continue never depends on an ad click or ad load success
 * - Ad failure does not block access to the destination
 */
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  code: string;
  linkId: string;
  visitorId: string;
  destination: string;
  nextUrl: string;
  isPro: boolean;
  pageNumber: 1 | 2;
  countdown: number;
  title?: string;
  monetagZoneId: string;
  monetagSdkId: string;
};

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [key: string]: any;
  }
}

export function AdPageClient({
  code,
  linkId,
  visitorId,
  destination,
  nextUrl,
  isPro,
  pageNumber,
  countdown: initialCountdown,
  title,
  monetagZoneId,
  monetagSdkId,
}: Props) {
  const [remaining, setRemaining] = useState(initialCountdown);
  const [ready, setReady]         = useState(false);
  const [loading, setLoading]     = useState(false);
  const startedAt                 = useRef<number>(Date.now());

  useEffect(() => {
    startedAt.current = Date.now();
    if (initialCountdown <= 0) { setReady(true); return; }
    const id = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) { clearInterval(id); setReady(true); return 0; }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [initialCountdown]);

  async function handleContinue() {
    if (!ready || loading) return;
    setLoading(true);
    const elapsed = Math.floor((Date.now() - startedAt.current) / 1000);
    // Fire-and-forget — navigation happens regardless
    fetch("/api/views/complete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ linkId, visitorId, elapsed, pageNumber }),
    }).catch(() => undefined);
    window.location.href = nextUrl;
  }

  const destHost = (() => {
    try { return new URL(destination).hostname; } catch { return destination; }
  })();

  const hasSdk = !!monetagZoneId && !!monetagSdkId;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col px-4 py-6 gap-5">

      {/* Monetag TMA SDK — loads only on this page */}
      {hasSdk ? (
        <Script
          src="//libtl.com/sdk.js"
          data-zone={monetagZoneId}
          data-sdk={monetagSdkId}
          strategy="lazyOnload"
        />
      ) : null}

      {/* Info strip */}
      <div className="rounded-xl border bg-muted/40 p-4">
        <p className="text-xs text-muted-foreground">
          Redirecting to{" "}
          <span className="font-medium text-foreground">{destHost}</span>
          {title ? ` — ${title}` : ""}
          {isPro ? ` (page ${pageNumber} of 2)` : ""}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          This is an ad-supported short link. Continue is available after
          the countdown regardless of ad delivery.
        </p>
      </div>

      {/* Advertisement slot — clearly labelled */}
      <div className="rounded-xl border p-4">
        <p className="mb-3 text-xs font-medium uppercase tracking-widest text-muted-foreground">
          Advertisement
        </p>
        <div className="min-h-[100px] flex items-center justify-center rounded-lg bg-muted/30">
          {hasSdk ? (
            <p className="text-xs text-muted-foreground">Ad loading</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Ad slot — configure Monetag zone in environment variables.
            </p>
          )}
        </div>
      </div>

      {/* Useful content between ad and Continue */}
      <div className="rounded-xl border p-5">
        <h2 className="text-sm font-medium">About this link</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You are about to visit{" "}
          <span className="font-medium text-foreground">{destHost}</span>.
          Short links on {" "}
          <span className="font-medium text-foreground">Earnway</span>{" "}
          pass through an ad page to help publishers earn from their traffic.
          Every destination is checked against Google Safe Browsing.
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          If this link is harmful,{" "}
          <a href={`/report?link=${code}`} className="underline">
            report it here
          </a>
          .
        </p>
      </div>

      {/* Countdown + Continue — at the bottom, away from ads */}
      <div className="flex flex-col items-center gap-4 rounded-xl border bg-card p-6">
        {!ready ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="size-4 shrink-0" />
            <span>
              Continue in{" "}
              <span className="tabular-nums font-semibold text-foreground">
                {remaining}s
              </span>
            </span>
          </div>
        ) : null}

        <Button
          size="lg"
          className="w-full max-w-xs"
          disabled={!ready || loading}
          onClick={handleContinue}
        >
          {loading
            ? "Redirecting"
            : ready
              ? "Continue to destination"
              : `Wait ${remaining}s`}
          <ArrowRight className="size-4" />
        </Button>

        <p className="text-xs text-muted-foreground">
          Destination: <span className="font-medium">{destHost}</span>
        </p>
      </div>
    </div>
  );
}
