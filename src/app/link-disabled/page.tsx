import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Link unavailable" };

export default function LinkDisabledPage() {
  return (
    <div className="surface-tint flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-sm text-center">
        <h1 className="text-xl font-semibold">This link is unavailable</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The owner has disabled this link. It may be re-enabled in future.
        </p>
        <Button className="mt-6" variant="outline" render={<Link href="/" />}>
          Go to Earnway
        </Button>
      </div>
    </div>
  );
}
