import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { AdminRevenueClient } from "@/components/admin-revenue-client";

export const metadata: Metadata = { title: "Revenue entry" };
export const instant = false;

export default async function AdminRevenuePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");

  const rows = await db.orm.public.AdRevenue
    .orderBy((r) => r.day.desc())
    .limit(30)
    .all();

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Revenue entry</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter the actual Monetag revenue for each day. Earnings are distributed
          immediately and held for review.
        </p>
      </div>
      <AdminRevenueClient
        rows={rows.map((r) => ({
          id: r.id,
          day: r.day,
          revenueUsd: Number(r.revenueUsd),
          distributed: r.distributed,
          createdAt: r.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
