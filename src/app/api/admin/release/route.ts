/**
 * POST /api/admin/release
 * Manually trigger the hold-release pass.
 */
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { releaseHeldEarnings } from "@/lib/earnings";
import { getSessionUser } from "@/lib/session";

export async function POST() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ ok: false, message: "Forbidden." }, { status: 403 });
  }

  const settings = await db.orm.public.Settings.where({ id: 1 }).first();
  const holdDays = settings?.holdDays ?? 3;

  const count = await db.transaction((tx) => releaseHeldEarnings(tx, holdDays));
  return NextResponse.json({ ok: true, released: count });
}
