import { describe, expect, it } from "vitest";
import {
  canWithdraw,
  roundUsd,
  splitDailyRevenue,
  usdToInr,
  userDayEarning,
} from "@/lib/earnings-math";

describe("daily revenue split", () => {
  it("splits recorded revenue between the plan pools by counted views", () => {
    const pools = splitDailyRevenue(10, 0.7, 0.75, 3, 2);
    expect(pools.standardPoolUsd).toBeCloseTo(4.2, 6);
    expect(pools.proPoolUsd).toBeCloseTo(3.0, 6);
  });

  it("returns empty pools when there is no revenue or no counted views", () => {
    expect(splitDailyRevenue(10, 0.7, 0.75, 0, 0)).toEqual({
      standardPoolUsd: 0,
      proPoolUsd: 0,
    });
    expect(splitDailyRevenue(0, 0.7, 0.75, 5, 5)).toEqual({
      standardPoolUsd: 0,
      proPoolUsd: 0,
    });
  });

  it("gives a user a proportional share of their plan pool", () => {
    expect(userDayEarning(4.2, 2, 3)).toBeCloseTo(2.8, 6);
    expect(userDayEarning(4.2, 0, 3)).toBe(0);
    expect(userDayEarning(4.2, 2, 0)).toBe(0);
  });

  it("rounds to six decimal places without floating point drift", () => {
    expect(roundUsd(0.1 + 0.2)).toBeCloseTo(0.3, 9);
  });
});

describe("withdrawal rules", () => {
  it("converts withdrawal amounts using the admin rate", () => {
    expect(usdToInr(6, 83)).toBe(498);
    expect(usdToInr(5.5, 83.25)).toBeCloseTo(457.88, 2);
  });

  it("enforces the minimum amount and the available balance", () => {
    expect(canWithdraw(10, 5, 5)).toBe(true);
    expect(canWithdraw(10, 4.99, 5)).toBe(false);
    expect(canWithdraw(4, 5, 5)).toBe(false);
    expect(canWithdraw(10, 10.01, 5)).toBe(false);
    expect(canWithdraw(10, -1, 5)).toBe(false);
  });
});
