import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { AdminSettingsClient } from "@/components/admin-settings-client";

export const metadata: Metadata = { title: "Settings" };
export const instant = false;

export default async function AdminSettingsPage() {
  const admin = await getSessionUser();
  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN") redirect("/dashboard");

  const s = await db.orm.public.Settings.where({ id: 1 }).first();

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Edit CPM estimates, revenue shares, limits and payout rates.
        </p>
      </div>
      <AdminSettingsClient
        initial={{
          cpmStandardEstimateUsd: Number(s?.cpmStandardEstimateUsd ?? 1.2),
          cpmProEstimateUsd:      Number(s?.cpmProEstimateUsd      ?? 2.4),
          revenueShareStandard:   Number(s?.revenueShareStandard   ?? 0.7),
          revenueSharePro:        Number(s?.revenueSharePro        ?? 0.75),
          usdInrRate:             Number(s?.usdInrRate             ?? 83),
          minWithdrawUsd:         Number(s?.minWithdrawUsd         ?? 5),
          holdDays:               s?.holdDays                      ?? 3,
          perVisitorDailyViews:   s?.perVisitorDailyViews          ?? 5,
          perIpDailyViews:        s?.perIpDailyViews               ?? 15,
          userDailyViewLimit:     s?.userDailyViewLimit            ?? 200,
          countdownSeconds:       s?.countdownSeconds              ?? 8,
        }}
      />
    </div>
  );
}
