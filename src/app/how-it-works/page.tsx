import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { appName } from "@/lib/site";

export const metadata: Metadata = { title: "How it works" };

const steps = [
  {
    title: "Create the link",
    body: "Sign in with Telegram, paste the destination URL, optionally choose a custom alias, and pick Standard or Pro. Standard shows one ad page before the destination, Pro shows two.",
  },
  {
    title: "Share the short link",
    body: `Your link looks like a normal ${appName} short URL. Nothing is installed, nothing downloads, and no browser permission prompts appear.`,
  },
  {
    title: "Visitor passes the ad page",
    body: "The visitor sees a clearly labelled ad slot and a short countdown. The Continue button stays live whether or not the ad loads, and no click on an ad is ever required or rewarded.",
  },
  {
    title: "The view is counted",
    body: "Only when the countdown completes is the view recorded. Self-views, repeat views by the same visitor, bot signatures, and proxy or VPN traffic are stored with their outcome but never paid.",
  },
  {
    title: "Revenue is recorded and shared",
    body: "The admin enters the actual ad network revenue for each day. A fixed share is split between publishers in proportion to counted views, so published rates remain estimates rather than guarantees.",
  },
  {
    title: "Withdraw by UPI",
    body: "New earnings are held for review, then released to your balance. Once the balance reaches the minimum, request a withdrawal to a UPI id and track its status in the dashboard.",
  },
] as const;

export default function HowItWorksPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">How it works</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        From destination URL to payout, in six steps, with the fraud checks
        applied at each stage.
      </p>
      <ol className="mt-8 grid gap-4 sm:grid-cols-2">
        {steps.map((step, index) => (
          <li key={step.title}>
            <Card>
              <CardContent className="p-6">
                <p className="text-xs font-medium text-primary">
                  Step {index + 1}
                </p>
                <h2 className="mt-2 font-medium">{step.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {step.body}
                </p>
              </CardContent>
            </Card>
          </li>
        ))}
      </ol>
      <div className="mt-8">
        <Button render={<Link href="/login" />}>Start with Telegram</Button>
      </div>
    </div>
  );
}
