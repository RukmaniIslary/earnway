import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BarChart3, Link2, TrendingUp, Wallet } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatCount, formatUsd } from "@/lib/money";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard" };
export const instant = false;

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const [linkCount, totalViews] = await Promise.all([
    db.orm.public.Link
      .where({ ownerId: user.id })
      .aggregate((a) => ({ count: a.count() })),
    db.orm.public.Link
      .where({ ownerId: user.id })
      .aggregate((a) => ({
        total: a.sum("viewsTotal"),
        valid: a.sum("viewsValid"),
      })),
  ]);

  const displayName = user.firstName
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
          Here is a summary of your account.
        </p>
      </div>

      {/* Stats row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Wallet className="size-3.5" /> Available balance
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatUsd(String(user.balanceUsd))}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button size="sm" variant="outline" render={<Link href="/dashboard/wallet" />}>
              Withdraw
            </Button>
          </CardContent>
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
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Released after the review hold.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Link2 className="size-3.5" /> Links
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatCount(linkCount.count)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button size="sm" variant="outline" render={<Link href="/dashboard/links" />}>
              Manage links
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <BarChart3 className="size-3.5" /> Counted views
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatCount(Number(totalViews.valid ?? 0))}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {formatCount(Number(totalViews.total ?? 0))} total visits
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick create */}
      <Card>
        <CardHeader>
          <CardTitle>Create a short link</CardTitle>
          <CardDescription>
            Go to the Links page to create, copy, enable or disable your links.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button render={<Link href="/dashboard/links" />}>
            Go to Links
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
