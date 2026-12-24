/**
 * Money formatting helpers. Values arrive from the database as BigNumber
 * instances (Prisma 8 numeric columns) or as plain strings or numbers.
 * All arithmetic that can affect balances lives in earnings-math.ts so it
 * stays unit-testable without a database.
 */

export function toNumber(value: unknown): number {
  if (value === null || value === undefined) return 0;
  const raw = typeof value === "number" ? value : String(value);
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatUsd(value: unknown): string {
  const n = toNumber(value);
  const digits = Math.abs(n) > 0 && Math.abs(n) < 0.01 ? 4 : 2;
  return `$${n.toFixed(digits)}`;
}

export function formatInr(value: unknown): string {
  const n = toNumber(value);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatCount(value: unknown): string {
  return new Intl.NumberFormat("en-IN").format(toNumber(value));
}
