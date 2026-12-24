import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Link not found" };

export default function NotFoundLinkPage() {
  return (
    <div className="surface-tint flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-sm text-center">
        <h1 className="text-xl font-semibold">Link not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This short link does not exist or has been removed.
        </p>
        <Button className="mt-6" variant="outline" render={<Link href="/" />}>
          Go to Earnway
        </Button>
      </div>
    </div>
  );
}
