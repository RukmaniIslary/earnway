import { describe, expect, it } from "vitest";
import { formatCount, formatInr, formatUsd, toNumber } from "@/lib/money";

describe("money formatting", () => {
  it("formats ordinary dollar amounts with two decimals", () => {
    expect(formatUsd("12.5")).toBe("$12.50");
    expect(formatUsd(0)).toBe("$0.00");
  });

  it("keeps four decimals for sub-cent values such as per-view earnings", () => {
    expect(formatUsd("0.001234")).toBe("$0.0012");
  });

  it("treats null, undefined and junk as zero instead of throwing", () => {
    expect(toNumber(null)).toBe(0);
    expect(toNumber(undefined)).toBe(0);
    expect(toNumber("not-a-number")).toBe(0);
    expect(formatUsd("not-a-number")).toBe("$0.00");
  });

  it("formats rupee amounts with the Indian grouping", () => {
    expect(formatInr("498")).toContain("498.00");
    expect(formatCount("100000")).toBe("1,00,000");
  });
});
