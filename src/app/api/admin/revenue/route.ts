/**
 * POST /api/admin/revenue
 * Admin enters actual Monetag revenue for a calendar day.
 * Triggers distribution immediately.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { distributeRevenue } from "@/lib/earnings";
import { getSessionUser } from "@/lib/session";
import { BigNumber } from "@prisma/orm-postgres/runtime";

const schema = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  revenueUsd: z.number().positive(),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ ok: false, message: "Forbidden." }, { status: 403 });
  }

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: parsed.error.issues[0]?.message ?? "Invalid." }, { status: 400 });
  }

  const { day, revenueUsd } = parsed.data;

  // Check for existing entry
  const existing = await db.orm.public.AdRevenue.where({ day }).first();
  if (existing?.distributed) {
    return NextResponse.json({ ok: false, message: "Revenue for this day has already been distributed." }, { status: 409 });
  }

  const settings = await db.orm.public.Settings.where({ id: 1 }).first();
  const shareStandard = Number(settings?.revenueShareStandard ?? 0.7);
  const sharePro      = Number(settings?.revenueSharePro      ?? 0.75);

  const result = await db.transaction(async (tx) => {
    // Upsert the revenue row
    await tx.orm.public.AdRevenue.upsert({
      create: {
        day,
        revenueUsd: new BigNumber(String(revenueUsd)),
        distributed: false,
        enteredBy: user.id,
      },
      update: {
        revenueUsd: new BigNumber(String(revenueUsd)),
        enteredBy: user.id,
      },
      conflictOn: ["day"],
    });

    const dist = await distributeRevenue(tx, day, revenueUsd, shareStandard, sharePro);

    // Mark distributed
    await tx.orm.public.AdRevenue
      .where({ day })
      .updateFirst({ distributed: true });

    return dist;
  });

  return NextResponse.json({ ok: true, ...result });
}

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ ok: false, message: "Forbidden." }, { status: 403 });
  }

  const rows = await db.orm.public.AdRevenue
    .orderBy((r) => r.day.desc())
    .limit(30)
    .all();

  return NextResponse.json({ ok: true, rows });
}
