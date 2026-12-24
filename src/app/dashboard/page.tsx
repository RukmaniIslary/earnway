import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Link2, TrendingUp, Wallet } from "lucide-react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getSessionUser } from "@/lib/session";
import { formatUsd } from "@/lib/money";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const displayName =
    user.firstName
      ? user.firstName
      : user.username
        ? `@${user.username}`
        : "there";

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Hi, {displayName}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Welcome to your Earnway dashboard.
        </p>
      </div>

      {/* Balance overview */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Wallet className="size-3.5" /> Available balance
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatUsd(String(user.balanceUsd))}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <TrendingUp className="size-3.5" /> Pending review
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatUsd(String(user.pendingUsd))}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Link2 className="size-3.5" /> Links
            </CardDescription>
            <CardTitle className="text-2xl">—</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Placeholder for link builder */}
      <Card>
        <CardHeader>
          <CardTitle>Your links</CardTitle>
          <CardDescription>
            Link creation, stats and earnings arrive in Stage 3.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button disabled>Create a short link</Button>
        </CardContent>
      </Card>
    </div>
  );
}
