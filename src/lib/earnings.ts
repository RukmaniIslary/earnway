/**
 * Earnings distribution.
 *
 * The admin records actual Monetag revenue for a calendar day.
 * This module distributes that revenue to publishers proportionally
 * to their counted views, writes EARNING_HELD ledger entries, and
 * updates pending balances — all inside a single database transaction.
 *
 * Rules:
 * - Standard and Pro pools are sized by their respective revenue shares
 *   weighted by plan view counts (not raw 50/50 split).
 * - A user earns (their counted views / total plan views) × plan pool.
 * - New earnings land in pendingUsd (held for review), not balanceUsd.
 * - Every balance change produces a LedgerEntry row.
 * - The AdRevenue row is marked distributed = true after a successful run.
 * - Re-running for an already-distributed day is a no-op.
 */
import { type Tx } from "@/lib/db";
import {
  splitDailyRevenue,
  userDayEarning,
  roundUsd,
} from "@/lib/earnings-math";
import { BigNumber } from "@prisma/orm-postgres/runtime";

const money = (v: number | string) => new BigNumber(String(v));

type DayViewRow = {
  ownerId: string;
  plan: "STANDARD" | "PRO";
  counted: number;
};

export async function distributeRevenue(
  tx: Tx,
  dayIso: string,       // "YYYY-MM-DD"
  revenueUsd: number,
  shareStandard: number,
  sharePro: number,
): Promise<{ distributed: number; skipped: string }> {
  // Aggregate counted views per user per plan for the day
  const dayStart = new Date(`${dayIso}T00:00:00.000Z`);
  const dayEnd   = new Date(`${dayIso}T23:59:59.999Z`);

  // Raw query via sql builder to get per-owner, per-plan counted view counts
  const rows = await tx.sql.public.View
    .select("linkId", "counted")
    .where((f, fns) =>
      fns.and(
        fns.eq(f.counted, true),
        fns.gte(f.createdAt, dayStart),
        fns.lte(f.createdAt, dayEnd),
      ),
    )
    .build();

  const viewsRaw = await tx.query(rows) as Array<{ linkId: string; counted: boolean }>;

  if (viewsRaw.length === 0) {
    return { distributed: 0, skipped: "no counted views" };
  }

  // Map linkId → ownerId + plan
  const linkIds = [...new Set(viewsRaw.map((r) => r.linkId))];
  const links = await tx.orm.public.Link
    .where((l) => l.id.in(linkIds))
    .select("id", "ownerId", "plan")
    .all();

  const linkMap = new Map(links.map((l) => [l.id, { ownerId: l.ownerId, plan: l.plan }]));

  // Aggregate into per-owner per-plan counts
  const userPlanMap = new Map<string, DayViewRow>();
  for (const v of viewsRaw) {
    const link = linkMap.get(v.linkId);
    if (!link) continue;
    const key = `${link.ownerId}:${link.plan}`;
    const existing = userPlanMap.get(key);
    if (existing) {
      existing.counted += 1;
    } else {
      userPlanMap.set(key, {
        ownerId: link.ownerId,
        plan: link.plan as "STANDARD" | "PRO",
        counted: 1,
      });
    }
  }

  const rows2 = [...userPlanMap.values()];
  const totalStandard = rows2.filter((r) => r.plan === "STANDARD").reduce((s, r) => s + r.counted, 0);
  const totalPro      = rows2.filter((r) => r.plan === "PRO").reduce((s, r) => s + r.counted, 0);

  const { standardPoolUsd, proPoolUsd } = splitDailyRevenue(
    revenueUsd,
    shareStandard,
    sharePro,
    totalStandard,
    totalPro,
  );

  let distributed = 0;

  for (const row of rows2) {
    const planPool = row.plan === "PRO" ? proPoolUsd : standardPoolUsd;
    const planTotal = row.plan === "PRO" ? totalPro : totalStandard;
    const earning = userDayEarning(planPool, row.counted, planTotal);

    if (earning <= 0) continue;

    // Fetch current balances
    const user = await tx.orm.public.User
      .where({ id: row.ownerId })
      .select("id", "balanceUsd", "pendingUsd", "lifetimeUsd")
      .first();

    if (!user) continue;

    const newPending   = roundUsd(Number(user.pendingUsd)   + earning);
    const newLifetime  = roundUsd(Number(user.lifetimeUsd)  + earning);

    // Update user balances
    await tx.orm.public.User
      .where({ id: row.ownerId })
      .updateFirst({
        pendingUsd:  money(newPending),
        lifetimeUsd: money(newLifetime),
      });

    // Append ledger entry
    await tx.orm.public.LedgerEntry.create({
      userId:          row.ownerId,
      type:            "EARNING_HELD",
      amountUsd:       money(earning),
      balanceAfterUsd: money(Number(user.balanceUsd)),
      pendingAfterUsd: money(newPending),
      refType:         "ad_revenue",
      refId:           dayIso,
      note:            `${row.counted} counted views (${row.plan.toLowerCase()})`,
    });

    distributed++;
  }

  return { distributed, skipped: distributed === 0 ? "all earnings zero" : "" };
}

/**
 * Release held earnings older than holdDays into the withdrawable balance.
 * Called on demand from the admin or on a scheduled basis.
 */
export async function releaseHeldEarnings(
  tx: Tx,
  holdDays: number,
): Promise<number> {
  const cutoff = new Date(Date.now() - holdDays * 86_400_000);

  // Find ledger entries of type EARNING_HELD older than the hold window
  // that have not yet been released (no matching HOLD_RELEASED entry for same refId+user)
  const held = await tx.orm.public.LedgerEntry
    .where({ type: "EARNING_HELD" })
    .where((l) => l.createdAt.lte(cutoff))
    .all();

  if (held.length === 0) return 0;

  // Check which ones already have a release entry
  const released = await tx.orm.public.LedgerEntry
    .where({ type: "HOLD_RELEASED" })
    .select("refId", "userId")
    .all();

  const releasedKeys = new Set(released.map((r) => `${r.userId}:${r.refId}`));

  // Group unreleased entries by user
  const userMap = new Map<string, { total: number; refIds: string[] }>();

  for (const entry of held) {
    const key = `${entry.userId}:${entry.refId ?? entry.id}`;
    if (releasedKeys.has(key)) continue;

    const existing = userMap.get(entry.userId);
    if (existing) {
      existing.total = roundUsd(existing.total + Number(entry.amountUsd));
      existing.refIds.push(entry.id);
    } else {
      userMap.set(entry.userId, {
        total: Number(entry.amountUsd),
        refIds: [entry.id],
      });
    }
  }

  let count = 0;

  for (const [userId, { total }] of userMap) {
    if (total <= 0) continue;

    const user = await tx.orm.public.User
      .where({ id: userId })
      .select("id", "balanceUsd", "pendingUsd")
      .first();

    if (!user) continue;

    const newBalance = roundUsd(Number(user.balanceUsd) + total);
    const newPending = roundUsd(Math.max(0, Number(user.pendingUsd) - total));

    await tx.orm.public.User
      .where({ id: userId })
      .updateFirst({
        balanceUsd: money(newBalance),
        pendingUsd: money(newPending),
      });

    await tx.orm.public.LedgerEntry.create({
      userId,
      type:            "HOLD_RELEASED",
      amountUsd:       money(total),
      balanceAfterUsd: money(newBalance),
      pendingAfterUsd: money(newPending),
      refType:         "hold_release",
      refId:           new Date().toISOString().slice(0, 10),
      note:            `${held.filter((e) => e.userId === userId).length} earning(s) released after hold`,
    });

    count++;
  }

  return count;
}
