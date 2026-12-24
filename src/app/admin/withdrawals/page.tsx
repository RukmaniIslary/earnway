import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { AdminWithdrawalsClient } from "@/components/admin-withdrawals-client";

export const metadata: Metadata = { title: "Withdrawals" };
export const instant = false;

export default async function AdminWithdrawalsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");

  const withdrawals = await db.orm.public.Withdrawal
    .orderBy((w) => w.requestedAt.desc())
    .limit(50)
    .all();

  // Fetch user display names
  const userIds = [...new Set(withdrawals.map((w) => w.userId))];
  const users = userIds.length > 0
    ? await db.orm.public.User
        .where((u) => u.id.in(userIds))
        .select("id", "firstName", "username", "telegramId")
        .all()
    : [];

  const userMap = new Map(users.map((u) => [
    u.id,
    u.firstName ?? (u.username ? `@${u.username}` : u.telegramId),
  ]));

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Withdrawals</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Approve, reject or mark withdrawals as paid.
        </p>
      </div>
      <AdminWithdrawalsClient
        withdrawals={withdrawals.map((w) => ({
          id: w.id,
          userId: w.userId,
          userName: userMap.get(w.userId) ?? w.userId,
          amountUsd: Number(w.amountUsd),
          amountInr: Number(w.amountInr),
          rateUsdInr: Number(w.rateUsdInr),
          upiId: w.upiId,
          status: w.status,
          adminNote: w.adminNote,
          requestedAt: w.requestedAt.toISOString(),
        }))}
      />
    </div>
  );
}
