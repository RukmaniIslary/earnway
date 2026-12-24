"use client";

/**
 * MiniAppAuth — mounts once in the root layout.
 *
 * When the page loads inside Telegram (window.Telegram.WebApp is present
 * and initData is non-empty), it immediately POSTs initData to
 * /api/auth/miniapp.  If the response says ok, it redirects to the app.
 * If the user is already on /app or /admin (already authenticated), it
 * does nothing.
 *
 * This runs before any user interaction — zero clicks required.
 */
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData: string;
        initDataUnsafe: {
          user?: {
            id: number;
            first_name: string;
            last_name?: string;
            username?: string;
            photo_url?: string;
          };
        };
        ready: () => void;
        expand: () => void;
      };
    };
  }
}

export function MiniAppAuth() {
  const router   = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const twa = window.Telegram?.WebApp;
    if (!twa || !twa.initData) return;

    // Tell Telegram the app is ready and expand to full height
    twa.ready();
    twa.expand();

    // Already on a protected page — session cookie exists, no need to re-auth
    if (pathname.startsWith("/app") || pathname.startsWith("/admin")) return;

    // Already on login — let the auto-login proceed silently
    void (async () => {
      try {
        const res  = await fetch("/api/auth/miniapp", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ initData: twa.initData }),
        });
        const data = (await res.json()) as { ok: boolean; redirectTo?: string };
        if (data.ok && data.redirectTo) {
          router.replace(data.redirectTo);
        }
      } catch {
        // Silent fail — user falls back to the normal login widget
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
