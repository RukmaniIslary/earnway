/**
 * Revenue split math, kept pure so the withdrawal and distribution tests
 * run without a database.
 *
 * Model: the admin records the actual Monetag revenue for a calendar day.
 * A fixed share of that revenue is payable to publishers, split between the
 * Standard pool and the Pro pool in proportion to each plan's counted views
 * for that day. A user's earning is their share of their plan's pool,
 * proportional to their counted views for the day.
 */

export type PlanPools = {
  standardPoolUsd: number;
  proPoolUsd: number;
};

const MICROS = 1_000_000;

export function roundUsd(value: number): number {
  return Math.round(value * MICROS) / MICROS;
}

export function splitDailyRevenue(
  revenueUsd: number,
  shareStandard: number,
  sharePro: number,
  validStandardViews: number,
  validProViews: number,
): PlanPools {
  const totalViews = validStandardViews + validProViews;
  if (!(revenueUsd > 0) || totalViews <= 0) {
    return { standardPoolUsd: 0, proPoolUsd: 0 };
  }

  const standardPool = roundUsd(
    revenueUsd * shareStandard * (validStandardViews / totalViews),
  );
  const proPool = roundUsd(
    revenueUsd * sharePro * (validProViews / totalViews),
  );

  return { standardPoolUsd: standardPool, proPoolUsd: proPool };
}

export function userDayEarning(
  planPoolUsd: number,
  userValidViews: number,
  planValidViews: number,
): number {
  if (planValidViews <= 0 || userValidViews <= 0) return 0;
  return roundUsd(planPoolUsd * (userValidViews / planValidViews));
}

export function usdToInr(amountUsd: number, rate: number): number {
  return Math.round(amountUsd * rate * 100) / 100;
}

export function canWithdraw(
  balanceUsd: number,
  amountUsd: number,
  minWithdrawUsd: number,
): boolean {
  return (
    amountUsd >= minWithdrawUsd && amountUsd > 0 && amountUsd <= balanceUsd
  );
}
