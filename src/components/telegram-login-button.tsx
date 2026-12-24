"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

type Props = {
  botUsername: string;
  /** Where to redirect after a successful sign-in. */
  redirectTo?: string;
};

declare global {
  interface Window {
    onTelegramAuth?: (user: Record<string, string>) => void;
  }
}

export function TelegramLoginButton({ botUsername, redirectTo = "/dashboard" }: Props) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // The Telegram widget calls this global function with the auth payload.
    window.onTelegramAuth = async (user) => {
      try {
        const response = await fetch("/api/auth/telegram", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(user),
        });
        const data = (await response.json()) as {
          ok: boolean;
          message?: string;
          redirectTo?: string;
        };
        if (data.ok) {
          router.push(data.redirectTo ?? redirectTo);
        } else {
          alert(data.message ?? "Sign-in failed. Please try again.");
        }
      } catch {
        alert("Sign-in failed. Please try again.");
      }
    };

    // Inject the Telegram widget script after the callback is registered.
    if (!containerRef.current) return;
    const script = document.createElement("script");
    script.src = "https://telegram.org/js/telegram-widget.js?22";
    script.async = true;
    script.setAttribute("data-telegram-login", botUsername);
    script.setAttribute("data-size", "large");
    script.setAttribute("data-onauth", "onTelegramAuth(user)");
    script.setAttribute("data-request-access", "write");
    containerRef.current.innerHTML = "";
    containerRef.current.appendChild(script);

    return () => {
      window.onTelegramAuth = undefined;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [botUsername]);

  return <div ref={containerRef} className="flex justify-center" />;
}
