/**
 * PATCH /api/admin/withdrawals/[id]
 * Admin approves, rejects or marks a withdrawal paid.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { BigNumber } from "@prisma/orm-postgres/runtime";

const money = (v: number | string) => new BigNumber(String(v));

const schema = z.object({
  action: z.enum(["approve", "reject", "paid"]),
  note: z.string().trim().max(500).optional().default(""),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ ok: false, message: "Forbidden." }, { status: 403 });
  }

  const { id } = await params;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: parsed.error.issues[0]?.message ?? "Invalid." }, { status: 400 });
  }

  const { action, note } = parsed.data;

  const withdrawal = await db.orm.public.Withdrawal
    .where({ id })
    .select("id", "userId", "amountUsd", "status")
    .first();

  if (!withdrawal) {
    return NextResponse.json({ ok: false, message: "Withdrawal not found." }, { status: 404 });
  }

  const statusMap = { approve: "APPROVED", reject: "REJECTED", paid: "PAID" } as const;
  const newStatus = statusMap[action];

  if (withdrawal.status === "PAID") {
    return NextResponse.json({ ok: false, message: "Already paid." }, { status: 409 });
  }

  await db.transaction(async (tx) => {
    await tx.orm.public.Withdrawal
      .where({ id })
      .updateFirst({
        status:      newStatus,
        adminNote:   note || null,
        processedAt: new Date(),
      });

    // If rejecting, refund the balance
    if (action === "reject") {
      const user = await tx.orm.public.User
        .where({ id: withdrawal.userId })
        .select("id", "balanceUsd", "pendingUsd")
        .first();

      if (user) {
        const newBalance = Number(user.balanceUsd) + Number(withdrawal.amountUsd);
        await tx.orm.public.User
          .where({ id: withdrawal.userId })
          .updateFirst({ balanceUsd: money(newBalance) });

        await tx.orm.public.LedgerEntry.create({
          userId:          withdrawal.userId,
          type:            "WITHDRAWAL_REJECTED",
          amountUsd:       money(Number(withdrawal.amountUsd)),
          balanceAfterUsd: money(newBalance),
          pendingAfterUsd: money(Number(user.pendingUsd)),
          refType:         "withdrawal",
          refId:           id,
          note:            note || "Withdrawal rejected",
        });
      }
    }

    if (action === "paid") {
      const user = await tx.orm.public.User
        .where({ id: withdrawal.userId })
        .select("id", "balanceUsd", "pendingUsd")
        .first();

      if (user) {
        await tx.orm.public.LedgerEntry.create({
          userId:          withdrawal.userId,
          type:            "WITHDRAWAL_PAID",
          amountUsd:       money(-Number(withdrawal.amountUsd)),
          balanceAfterUsd: money(Number(user.balanceUsd)),
          pendingAfterUsd: money(Number(user.pendingUsd)),
          refType:         "withdrawal",
          refId:           id,
          note:            note || "Withdrawal paid",
        });
      }
    }
  });

  return NextResponse.json({ ok: true, status: newStatus });
}
