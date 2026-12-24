import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { supportEmail } from "@/lib/site";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Contact</h1>
      <p className="mt-2 text-muted-foreground">
        For account questions, payout status, or abuse reports that need
        urgent attention, email the support inbox.
      </p>
      <div className="mt-6 flex items-center gap-3 rounded-lg border p-4">
        <Mail className="size-5 text-primary" />
        <a href={`mailto:${supportEmail}`} className="font-medium underline">
          {supportEmail}
        </a>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        Include the short link code and, for payout questions, the UPI id you
        registered. Support replies within two business days.
      </p>
    </div>
  );
}
