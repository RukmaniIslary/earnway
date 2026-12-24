"use client";

/**
 * Ad page client component.
 *
 * Layout order (top to bottom):
 *   1. Info strip — link title and "this is an ad-supported page" notice
 *   2. Advertisement label + ad slot (Monetag tags)
 *   3. Content section — original, useful copy relevant to the destination
 *   4. Countdown + Continue button — far from the ad slot
 *
 * Continue fires /api/views/complete, then navigates to nextUrl.
 * If the API call fails the button still navigates — ads must never block access.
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
  vignettTagUrl: string;
  inPagePushTagUrl: string;
};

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
  vignettTagUrl,
  inPagePushTagUrl,
}: Props) {
  const [remaining, setRemaining] = useState(initialCountdown);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const startedAt = useRef<number>(Date.now());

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
    // Fire-and-forget — navigation happens regardless of outcome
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

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col px-4 py-8 gap-6">

      {/* Info strip */}
      <div className="rounded-xl border bg-muted/40 p-4">
        <p className="text-xs text-muted-foreground">
          You are being redirected to{" "}
          <span className="font-medium text-foreground">{destHost}</span>
          {title ? ` — ${title}` : ""}
          {isPro ? ` (page ${pageNumber} of 2)` : ""}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          This is an ad-supported short link. Viewing the ad funds the publisher.
          Continue is available after the countdown regardless of ad delivery.
        </p>
      </div>

      {/* Advertisement slot — clearly labelled, kept away from Continue */}
      <div className="rounded-xl border p-4">
        <p className="mb-3 text-xs font-medium uppercase tracking-widest text-muted-foreground">
          Advertisement
        </p>
        <div className="min-h-[90px] flex items-center justify-center rounded-lg bg-muted/30">
          {/* Monetag Vignette Banner */}
          {vignettTagUrl ? (
            <Script
              src={vignettTagUrl}
              strategy="lazyOnload"
              data-zone={process.env["NEXT_PUBLIC_MONETAG_VIGNETTE_ZONE_ID"]}
            />
          ) : (
            <p className="text-xs text-muted-foreground">
              Ad slot — configure Monetag zone in environment variables.
            </p>
          )}
          {/* Monetag In-Page Push */}
          {inPagePushTagUrl ? (
            <Script
              src={inPagePushTagUrl}
              strategy="lazyOnload"
              data-zone={process.env["NEXT_PUBLIC_MONETAG_IN_PAGE_PUSH_ZONE_ID"]}
            />
          ) : null}
        </div>
      </div>

      {/* Original content — useful context between ad and Continue */}
      <div className="rounded-xl border p-5">
        <h2 className="text-sm font-medium">About this link</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You are about to visit{" "}
          <span className="font-medium text-foreground">{destHost}</span>.
          Short links on Earnway pass through an ad page to help publishers earn
          from their traffic. The destination is checked against Google Safe
          Browsing before it goes live.
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          If you believe this link is harmful or misleading you can{" "}
          <a href={`/report?link=${code}`} className="underline">
            report it
          </a>
          .
        </p>
      </div>

      {/* Countdown + Continue — at the bottom, away from the ad slot */}
      <div className="flex flex-col items-center gap-4 rounded-xl border bg-card p-6">
        {!ready ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="size-4 shrink-0" />
            <span>
              Continue available in{" "}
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
          {loading ? "Redirecting" : ready ? "Continue to destination" : `Wait ${remaining}s`}
          <ArrowRight className="size-4" />
        </Button>
        <p className="text-xs text-muted-foreground">
          You will be taken to{" "}
          <span className="font-medium">{destHost}</span>
        </p>
      </div>
    </div>
  );
}
