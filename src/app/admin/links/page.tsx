import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { AdminLinksClient } from "@/components/admin-links-client";

export const metadata: Metadata = { title: "Links" };
export const instant = false;

export default async function AdminLinksPage() {
  const admin = await getSessionUser();
  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN") redirect("/dashboard");

  const links = await db.orm.public.Link
    .orderBy((l) => l.createdAt.desc())
    .limit(100)
    .all();

  const ownerIds = [...new Set(links.map((l) => l.ownerId))];
  const owners = ownerIds.length > 0
    ? await db.orm.public.User
        .where((u) => u.id.in(ownerIds))
        .select("id", "firstName", "username", "telegramId")
        .all()
    : [];

  const ownerMap = new Map(owners.map((u) => [
    u.id,
    u.firstName ?? (u.username ? `@${u.username}` : u.telegramId),
  ]));

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Links</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Disable or delete any link across all users.
        </p>
      </div>
      <AdminLinksClient
        links={links.map((l) => ({
          id: l.id,
          code: l.code,
          destination: l.destination,
          title: l.title,
          plan: l.plan,
          disabled: l.disabled,
          viewsTotal: l.viewsTotal,
          viewsValid: l.viewsValid,
          ownerName: ownerMap.get(l.ownerId) ?? l.ownerId,
          createdAt: l.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
