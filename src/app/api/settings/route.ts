import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { defaultRates } from "@/lib/site";

export async function GET() {
  try {
    const settings = await db.orm.public.Settings.where({ id: 1 }).first();
    if (!settings) {
      return NextResponse.json({ ok: true, rates: defaultRates });
    }

    return NextResponse.json({
      ok: true,
      rates: {
        standardCpmEstimateUsd: Number(settings.cpmStandardEstimateUsd),
        proCpmEstimateUsd: Number(settings.cpmProEstimateUsd),
        standardRevenueShare: Number(settings.revenueShareStandard),
        proRevenueShare: Number(settings.revenueSharePro),
        minWithdrawUsd: Number(settings.minWithdrawUsd),
        usdInrRate: Number(settings.usdInrRate),
        holdDays: settings.holdDays,
      },
    });
  } catch {
    return NextResponse.json({ ok: true, rates: defaultRates });
  }
}
