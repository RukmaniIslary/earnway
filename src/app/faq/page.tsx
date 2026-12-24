import type { Metadata } from "next";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { formatUsd } from "@/lib/money";
import { defaultRates } from "@/lib/site";

export const metadata: Metadata = { title: "FAQ" };

const faqs = [
  {
    q: "When does a view count?",
    a: "Only when the visitor stays on the ad page until the countdown finishes and then continues. Leaving early, refreshing, or arriving as the same visitor again does not count.",
  },
  {
    q: "Why are rates called estimates?",
    a: "Because payouts are derived from the ad revenue the service actually records each day. If advertisers pay less for a day's traffic, that day's earnings are lower, and the published estimate is never treated as a promise.",
  },
  {
    q: "Which traffic is not paid?",
    a: "Views from the link owner, repeated views by the same visitor, bot signatures, and traffic from proxies or VPNs. These are recorded with an outcome so you can see them in your dashboard.",
  },
  {
    q: "How long do earnings take to become withdrawable?",
    a: "New earnings are held for review first. After the review window they are released to your withdrawable balance, and the dashboard shows both numbers separately.",
  },
  {
    q: "How do withdrawals work?",
    a: `Request a payout to a UPI id once your balance is at least ${formatUsd(defaultRates.minWithdrawUsd)}. The admin approves, rejects or marks the request paid, and the amount is converted at the USD to INR rate set at approval time.`,
  },
  {
    q: "What destinations are not allowed?",
    a: "Phishing, malware and adult destinations are blocked at creation time using Google Safe Browsing and removed when reported. See the acceptable use page for the full list.",
  },
] as const;

export default function FaqPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">
        Frequently asked questions
      </h1>
      <Accordion className="mt-8">
        {faqs.map((item) => (
          <AccordionItem key={item.q} value={item.q}>
            <AccordionTrigger>{item.q}</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">
              {item.a}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
