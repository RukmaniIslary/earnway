import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { AdminUsersClient } from "@/components/admin-users-client";

export const metadata: Metadata = { title: "Users" };
export const instant = false;

export default async function AdminUsersPage() {
  const admin = await getSessionUser();
  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN") redirect("/dashboard");

  const users = await db.orm.public.User
    .orderBy((u) => u.createdAt.desc())
    .limit(100)
    .all();

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage accounts, ban users and change roles.
        </p>
      </div>
      <AdminUsersClient
        users={users.map((u) => ({
          id: u.id,
          telegramId: u.telegramId,
          username: u.username,
          firstName: u.firstName,
          role: u.role,
          banned: u.banned,
          banReason: u.banReason,
          balanceUsd: Number(u.balanceUsd),
          lifetimeUsd: Number(u.lifetimeUsd),
          createdAt: u.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
