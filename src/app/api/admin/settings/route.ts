/**
 * PATCH /api/admin/settings — update the Settings singleton row.
 * GET  /api/admin/settings — return current settings.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { BigNumber } from "@prisma/orm-postgres/runtime";

const money = (v: number) => new BigNumber(String(v));

const schema = z.object({
  cpmStandardEstimateUsd: z.number().positive().optional(),
  cpmProEstimateUsd:      z.number().positive().optional(),
  revenueShareStandard:   z.number().min(0).max(1).optional(),
  revenueSharePro:        z.number().min(0).max(1).optional(),
  usdInrRate:             z.number().positive().optional(),
  minWithdrawUsd:         z.number().positive().optional(),
  holdDays:               z.number().int().min(0).max(30).optional(),
  perVisitorDailyViews:   z.number().int().min(1).optional(),
  perIpDailyViews:        z.number().int().min(1).optional(),
  userDailyViewLimit:     z.number().int().min(1).optional(),
  countdownSeconds:       z.number().int().min(3).max(60).optional(),
});

export async function PATCH(request: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ ok: false, message: "Forbidden." }, { status: 403 });
  }

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid." },
      { status: 400 },
    );
  }

  const d = parsed.data;

  // Build update object with only the fields that were provided
  await db.orm.public.Settings
    .where({ id: 1 })
    .updateFirst({
      ...(d.cpmStandardEstimateUsd !== undefined && { cpmStandardEstimateUsd: money(d.cpmStandardEstimateUsd) }),
      ...(d.cpmProEstimateUsd      !== undefined && { cpmProEstimateUsd:      money(d.cpmProEstimateUsd) }),
      ...(d.revenueShareStandard   !== undefined && { revenueShareStandard:   money(d.revenueShareStandard) }),
      ...(d.revenueSharePro        !== undefined && { revenueSharePro:        money(d.revenueSharePro) }),
      ...(d.usdInrRate             !== undefined && { usdInrRate:             money(d.usdInrRate) }),
      ...(d.minWithdrawUsd         !== undefined && { minWithdrawUsd:         money(d.minWithdrawUsd) }),
      ...(d.holdDays               !== undefined && { holdDays:               d.holdDays }),
      ...(d.perVisitorDailyViews   !== undefined && { perVisitorDailyViews:   d.perVisitorDailyViews }),
      ...(d.perIpDailyViews        !== undefined && { perIpDailyViews:        d.perIpDailyViews }),
      ...(d.userDailyViewLimit     !== undefined && { userDailyViewLimit:     d.userDailyViewLimit }),
      ...(d.countdownSeconds       !== undefined && { countdownSeconds:       d.countdownSeconds }),
    });

  return NextResponse.json({ ok: true });
}

export async function GET() {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ ok: false }, { status: 403 });
  }
  const settings = await db.orm.public.Settings.where({ id: 1 }).first();
  return NextResponse.json({ ok: true, settings });
}
