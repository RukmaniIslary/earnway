"use client";

/**
 * Ad page — Monetag Rewarded Interstitial for Telegram Mini Apps.
 *
 * Flow:
 * 1. User arrives — sees lock icon and "Watch Ad" button
 * 2. User taps "Watch Ad" — Monetag 15s ad plays AND countdown runs in parallel
 * 3. Continue unlocks when BOTH ad finishes AND countdown reaches zero
 *    (whichever takes longer — no double-waiting)
 * 4. User taps Continue → destination opens
 *
 * Continue always unlocks after countdown regardless of ad outcome.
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
  const [adWatched,   setAdWatched]   = useState(false);
  const [adStarted,   setAdStarted]   = useState(false);
  const [adLoading,   setAdLoading]   = useState(false);
  const [remaining,   setRemaining]   = useState(initialCountdown);
  const [countdownDone, setCountdownDone] = useState(initialCountdown <= 0);
  const [continuing,  setContinuing]  = useState(false);
  const startedAt = useRef<number>(0);
  const timerRef  = useRef<ReturnType<typeof setInterval> | null>(null);

  const totalSteps = isPro ? 2 : 1;
  const hasSdk     = !!monetagZoneId && !!monetagSdkId;

  // Ready when BOTH ad watched AND countdown done
  // If no SDK — ready when countdown done
  const ready = hasSdk
    ? adWatched && countdownDone
    : countdownDone;

  // Start countdown as soon as Watch Ad is tapped (or immediately if no SDK)
  function startCountdown() {
    if (timerRef.current) return; // already running
    startedAt.current = Date.now();
    if (initialCountdown <= 0) { setCountdownDone(true); return; }
    timerRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setCountdownDone(true);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
  }

  // No SDK — start countdown immediately on mount
  useEffect(() => {
    if (hasSdk) return;
    const t = setTimeout(() => { startCountdown(); }, 0);
    return () => {
      clearTimeout(t);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function watchAd() {
    if (adLoading || adStarted) return;
    setAdLoading(true);
    setAdStarted(true);

    // Start countdown in parallel with the ad
    startCountdown();

    const showFn = window[monetagSdkId];
    if (typeof showFn === "function") {
      try {
        const result = showFn();
        if (result && typeof result.then === "function") {
          result
            .then(() => { setAdWatched(true); setAdLoading(false); })
            .catch(() => { setAdWatched(true); setAdLoading(false); });
        } else {
          setTimeout(() => { setAdWatched(true); setAdLoading(false); }, 500);
        }
      } catch {
        setAdWatched(true);
        setAdLoading(false);
      }
    } else {
      // SDK not ready — treat ad as done after 1s, countdown still runs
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

      {/* Monetag TMA SDK — loads only on this page */}
      {hasSdk ? (
        <Script
          src="//libtl.com/sdk.js"
          data-zone={monetagZoneId}
          data-sdk={monetagSdkId}
          strategy="lazyOnload"
        />
      ) : null}

      <div className="w-full max-w-sm">
        <div className="rounded-2xl border bg-card shadow-sm overflow-hidden">

          {/* Header */}
          <div className="p-6 text-center border-b">
            <p className="text-primary font-semibold text-lg">
              Start Earning Money
            </p>
            {title ? (
              <p className="mt-1 text-sm text-muted-foreground">{title}</p>
            ) : null}
          </div>

          <div className="flex flex-col items-center py-8 px-6 gap-6">

            {/* Lock / Unlock */}
            <div className="rounded-full border-4 border-primary/20 p-5">
              {ready ? (
                <Unlock className="size-10 text-primary" />
              ) : (
                <Lock className="size-10 text-muted-foreground" />
              )}
            </div>

            {/* Step */}
            <p className="text-sm text-muted-foreground">
              Step {pageNumber} of {totalSteps}
            </p>

            {/* Countdown — shows once ad started or no SDK */}
            {(adStarted || !hasSdk) && !countdownDone ? (
              <div className="text-center">
                <span className="text-4xl font-bold tabular-nums text-primary">
                  {String(Math.floor(remaining / 60)).padStart(2, "0")}:
                  {String(remaining % 60).padStart(2, "0")}
                </span>
                {hasSdk && !adWatched ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Ad playing
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Watch Ad — shown before ad starts */}
            {hasSdk && !adStarted ? (
              <Button
                size="lg"
                className="w-full"
                disabled={adLoading}
                onClick={watchAd}
              >
                {adLoading ? "Loading" : `Watch Ad (${pageNumber}/${totalSteps})`}
              </Button>
            ) : null}

            {/* Continue */}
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
              Going to: <span className="font-medium">{destHost}</span>
            </p>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Secured by <span className="font-medium">Earnway</span>
          {" · "}
          <a href={`/report?link=${code}`} className="underline">Report link</a>
        </p>
      </div>
    </div>
  );
}
