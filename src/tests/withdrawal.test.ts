import { describe, expect, it } from "vitest";
import { canWithdraw, usdToInr, splitDailyRevenue, userDayEarning } from "@/lib/earnings-math";

describe("withdrawal rules", () => {
  it("allows withdrawal when balance meets minimum", () => {
    expect(canWithdraw(10, 5, 5)).toBe(true);
    expect(canWithdraw(10, 7, 5)).toBe(true);
    expect(canWithdraw(5, 5, 5)).toBe(true);
  });

  it("blocks withdrawal below minimum", () => {
    expect(canWithdraw(10, 4.99, 5)).toBe(false);
    expect(canWithdraw(10, 0, 5)).toBe(false);
  });

  it("blocks withdrawal exceeding balance", () => {
    expect(canWithdraw(4, 5, 5)).toBe(false);
    expect(canWithdraw(10, 10.01, 5)).toBe(false);
  });

  it("converts USD to INR correctly", () => {
    expect(usdToInr(5, 83)).toBe(415);
    expect(usdToInr(10, 83.5)).toBeCloseTo(835, 1);
  });
});

describe("earnings distribution", () => {
  it("distributes a full day revenue proportionally", () => {
    // 10 USD revenue, 70% standard share, 75% pro share
    // 3 standard views, 2 pro views
    const pools = splitDailyRevenue(10, 0.7, 0.75, 3, 2);

    // Standard pool = 10 * 0.7 * (3/5) = 4.2
    expect(pools.standardPoolUsd).toBeCloseTo(4.2, 5);
    // Pro pool = 10 * 0.75 * (2/5) = 3.0
    expect(pools.proPoolUsd).toBeCloseTo(3.0, 5);

    // User with 2 out of 3 standard views earns 2/3 of 4.2 = 2.8
    expect(userDayEarning(pools.standardPoolUsd, 2, 3)).toBeCloseTo(2.8, 5);
    // User with all 2 pro views earns 100% of 3.0 = 3.0
    expect(userDayEarning(pools.proPoolUsd, 2, 2)).toBeCloseTo(3.0, 5);
  });

  it("gives nothing when there is no revenue or no views", () => {
    expect(splitDailyRevenue(0, 0.7, 0.75, 10, 10)).toEqual({ standardPoolUsd: 0, proPoolUsd: 0 });
    expect(splitDailyRevenue(10, 0.7, 0.75, 0, 0)).toEqual({ standardPoolUsd: 0, proPoolUsd: 0 });
  });

  it("gives nothing when a user has no counted views", () => {
    expect(userDayEarning(4.2, 0, 10)).toBe(0);
  });
});
