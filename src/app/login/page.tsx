import type { Metadata } from "next";
import { LoginPageClient } from "@/components/login-page-client";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  const botUsername =
    process.env["NEXT_PUBLIC_TELEGRAM_BOT_USERNAME"] ||
    process.env["TELEGRAM_BOT_USERNAME"] ||
    "";

  return <LoginPageClient botUsername={botUsername} />;
}
