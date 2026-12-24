/**
 * POST /api/withdrawals
 * Publisher requests a UPI withdrawal.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { canWithdraw, usdToInr } from "@/lib/earnings-math";
import { getSessionUser } from "@/lib/session";
import { BigNumber } from "@prisma/orm-postgres/runtime";

const money = (v: number | string) => new BigNumber(String(v));

const schema = z.object({
  amountUsd: z.number().positive(),
  upiId: z.string().trim().min(5).max(254).regex(
    /^[\w.\-]+@[\w.\-]+$/,
    "UPI id must be in the format name@bank",
  ),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, message: "Not authenticated." }, { status: 401 });
  }
  if (user.banned) {
    return NextResponse.json({ ok: false, message: "Account suspended." }, { status: 403 });
  }

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: parsed.error.issues[0]?.message ?? "Invalid." }, { status: 400 });
  }

  const { amountUsd, upiId } = parsed.data;

  const settings = await db.orm.public.Settings.where({ id: 1 }).first();
  const minWithdraw = Number(settings?.minWithdrawUsd ?? 5);
  const rate        = Number(settings?.usdInrRate ?? 83);

  // Re-fetch user balance inside transaction to avoid TOCTOU
  const result = await db.transaction(async (tx) => {
    const freshUser = await tx.orm.public.User
      .where({ id: user.id })
      .select("id", "balanceUsd", "pendingUsd")
      .first();

    if (!freshUser) return { ok: false, message: "User not found." };

    const balance = Number(freshUser.balanceUsd);

    if (!canWithdraw(balance, amountUsd, minWithdraw)) {
      return {
        ok: false,
        message: balance < amountUsd
          ? `Insufficient balance. Available: $${balance.toFixed(2)}`
          : `Minimum withdrawal is $${minWithdraw.toFixed(2)}`,
      };
    }

    const amountInr = usdToInr(amountUsd, rate);
    const newBalance = balance - amountUsd;

    // Deduct from balance and create withdrawal record atomically
    await tx.orm.public.User
      .where({ id: user.id })
      .updateFirst({ balanceUsd: money(newBalance) });

    const withdrawal = await tx.orm.public.Withdrawal.create({
      userId:     user.id,
      amountUsd:  money(amountUsd),
      amountInr:  money(amountInr),
      rateUsdInr: money(rate),
      upiId,
      status:     "PENDING",
    });

    await tx.orm.public.LedgerEntry.create({
      userId:          user.id,
      type:            "WITHDRAWAL_REQUESTED",
      amountUsd:       money(-amountUsd),
      balanceAfterUsd: money(newBalance),
      pendingAfterUsd: money(Number(freshUser.pendingUsd)),
      refType:         "withdrawal",
      refId:           withdrawal.id,
      note:            `UPI: ${upiId} @ ₹${rate}/USD`,
    });

    return { ok: true, withdrawal };
  });

  if (!result.ok) {
    return NextResponse.json(result, { status: 400 });
  }

  return NextResponse.json(result);
}
