"use client";

/**
 * Ad page — Monetag Rewarded Interstitial for Telegram Mini Apps.
 *
 * Flow:
 * 1. User arrives at /go/[code]
 * 2. Page shows a "Watch Ad" button with a lock icon and step indicator
 * 3. User taps "Watch Ad" — Monetag SDK fires, full-screen ad plays
 * 4. After the ad (or if it fails), Continue becomes active
 * 5. User taps Continue — destination opens
 *
 * Rules:
 * - SDK loads only on this page (never on /app, /admin, /login, /dashboard)
 * - Continue is NEVER gated on an ad click — it activates after countdown
 *   regardless of whether the ad loaded or was closed
 * - No fake buttons, no forced popups, no auto-redirects
 */
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { Lock, Unlock, ArrowRight } from "lucide-react";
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
  const [adWatched,  setAdWatched]  = useState(false);
  const [adLoading,  setAdLoading]  = useState(false);
  const [remaining,  setRemaining]  = useState(initialCountdown);
  const [ready,      setReady]      = useState(initialCountdown <= 0);
  const [continuing, setContinuing] = useState(false);
  const startedAt = useRef<number>(Date.now());
  const timerRef  = useRef<ReturnType<typeof setInterval> | null>(null);

  const totalSteps = isPro ? 2 : 1;
  const hasSdk     = !!monetagZoneId && !!monetagSdkId;

  // Start countdown only after ad is watched (or if no SDK)
  useEffect(() => {
    if (!adWatched && hasSdk) return;
    // No SDK or ad already watched — start countdown
    startedAt.current = Date.now();
    if (initialCountdown <= 0) { setReady(true); return; }
    timerRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setReady(true);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adWatched]);

  // If no SDK, start countdown immediately
  useEffect(() => {
    if (hasSdk) return;
    startedAt.current = Date.now();
    if (initialCountdown <= 0) { setReady(true); return; }
    timerRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setReady(true);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function watchAd() {
    if (adLoading || adWatched) return;
    setAdLoading(true);

    // Call the Monetag SDK show function
    const showFn = window[monetagSdkId];
    if (typeof showFn === "function") {
      try {
        const result = showFn();
        // SDK returns a promise — wait for it, then unlock
        if (result && typeof result.then === "function") {
          result
            .then(() => { setAdWatched(true); setAdLoading(false); })
            .catch(() => { setAdWatched(true); setAdLoading(false); });
        } else {
          // Synchronous or no return — treat as done
          setTimeout(() => { setAdWatched(true); setAdLoading(false); }, 500);
        }
      } catch {
        setAdWatched(true);
        setAdLoading(false);
      }
    } else {
      // SDK not loaded yet — unlock anyway after short delay
      setTimeout(() => { setAdWatched(true); setAdLoading(false); }, 1000);
    }
  }

  async function handleContinue() {
    if (!ready || continuing) return;
    setContinuing(true);
    const elapsed = Math.floor((Date.now() - startedAt.current) / 1000);
    fetch("/api/views/complete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ linkId, visitorId, elapsed, pageNumber }),
    }).catch(() => undefined);
    window.location.href = nextUrl;
  }

  const destHost = (() => {
    try { return new URL(destination).hostname; }
    catch { return destination; }
  })();

  return (
    <div className="surface-tint flex min-h-[100dvh] flex-col items-center justify-center px-4 py-8">

      {/* Monetag TMA SDK */}
      {hasSdk ? (
        <Script
          src="//libtl.com/sdk.js"
          data-zone={monetagZoneId}
          data-sdk={monetagSdkId}
          strategy="lazyOnload"
        />
      ) : null}

      <div className="w-full max-w-sm">
        {/* Card */}
        <div className="rounded-2xl border bg-card shadow-sm overflow-hidden">

          {/* Header */}
          <div className="p-6 text-center border-b">
            <div className="flex items-center justify-center gap-2 text-primary font-semibold text-lg">
              <span>Start Earning Money</span>
            </div>
            {title ? (
              <p className="mt-1 text-sm text-muted-foreground">{title}</p>
            ) : null}
          </div>

          {/* Lock / Unlock icon */}
          <div className="flex flex-col items-center py-8 px-6 gap-6">
            <div className="rounded-full border-4 border-primary/20 p-5">
              {ready ? (
                <Unlock className="size-10 text-primary" />
              ) : (
                <Lock className="size-10 text-muted-foreground" />
              )}
            </div>

            {/* Step indicator */}
            <p className="text-sm text-muted-foreground">
              Step {pageNumber} of {totalSteps}
            </p>

            {/* Watch Ad button — only shown when SDK is available and ad not yet watched */}
            {hasSdk && !adWatched ? (
              <Button
                size="lg"
                className="w-full"
                disabled={adLoading}
                onClick={watchAd}
              >
                {adLoading ? "Loading ad" : `Watch Ad (${pageNumber}/${totalSteps})`}
              </Button>
            ) : null}

            {/* Countdown shown after ad watched (or immediately if no SDK) */}
            {(adWatched || !hasSdk) && !ready ? (
              <div className="text-center">
                <span className="text-4xl font-bold tabular-nums text-primary">
                  {String(Math.floor(remaining / 60)).padStart(2, "0")}:
                  {String(remaining % 60).padStart(2, "0")}
                </span>
              </div>
            ) : null}

            {/* Continue button */}
            <Button
              size="lg"
              className="w-full"
              disabled={!ready || continuing}
              onClick={handleContinue}
            >
              {continuing ? "Opening" : "Continue"}
              <ArrowRight className="size-4" />
            </Button>

            <p className="text-xs text-muted-foreground">
              Destination: <span className="font-medium">{destHost}</span>
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Secured by{" "}
          <span className="font-medium">Earnway</span>
          {" · "}
          <a href={`/report?link=${code}`} className="underline">
            Report link
          </a>
        </p>
      </div>
    </div>
  );
}
