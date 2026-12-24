import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardLinksClient } from "@/components/dashboard-links-client";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Links" };
export const instant = false;

export default async function LinksPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const links = await db.orm.public.Link
    .where({ ownerId: user.id })
    .orderBy((l) => l.createdAt.desc())
    .all();

  const appUrl =
    process.env["NEXT_PUBLIC_APP_URL"]?.replace(/\/$/, "") ??
    "https://earnway.vercel.app";

  const serialized = links.map((l) => ({
    id: l.id,
    code: l.code,
    destination: l.destination,
    title: l.title,
    plan: l.plan,
    disabled: l.disabled,
    viewsTotal: l.viewsTotal,
    viewsValid: l.viewsValid,
    createdAt: l.createdAt.toISOString(),
  }));

  return (
    <DashboardLinksClient
      initialLinks={serialized}
      appUrl={appUrl}
    />
  );
}
