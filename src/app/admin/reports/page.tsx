import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { AdminReportsClient } from "@/components/admin-reports-client";

export const metadata: Metadata = { title: "Reports" };
export const instant = false;

export default async function AdminReportsPage() {
  const admin = await getSessionUser();
  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN") redirect("/dashboard");

  const reports = await db.orm.public.AbuseReport
    .orderBy((r) => r.createdAt.desc())
    .limit(50)
    .all();

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Abuse reports</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review and resolve reports submitted by visitors.
        </p>
      </div>
      <AdminReportsClient
        reports={reports.map((r) => ({
          id: r.id,
          shortCode: r.shortCode,
          destination: r.destination,
          category: r.category,
          details: r.details,
          status: r.status,
          adminNote: r.adminNote,
          reporterContact: r.reporterContact,
          createdAt: r.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
