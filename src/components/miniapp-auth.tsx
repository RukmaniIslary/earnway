"use client";

/**
 * MiniAppAuth — mounts once in the root layout.
 *
 * When inside Telegram WebApp:
 * - Calls twa.ready() and twa.expand() immediately
 * - If already on /app or /admin, does nothing (already authenticated)
 * - Otherwise sends initData to /api/auth/miniapp and redirects
 *
 * The login page has its own Mini App detection that shows a loading
 * screen instead of the widget — this component handles all other pages.
 */
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData: string;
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

    twa.ready();
    twa.expand();

    // Already authenticated — stay put
    if (pathname.startsWith("/app") || pathname.startsWith("/admin")) return;

    // Login page handles its own Mini App auth — skip here
    if (pathname === "/login") return;

    // Any other page inside Telegram — redirect to app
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
        // Silent fail
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
