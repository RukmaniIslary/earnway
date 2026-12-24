/**
 * Visitor fingerprinting for the redirect / ad flow.
 *
 * We never store raw IPs. The visitor gets an anonymous id cookie
 * that is stable per browser and used to enforce per-visitor daily limits.
 * The IP hash is computed server-side from the HMAC'd client IP.
 */
import { randomBytes } from "node:crypto";

export const VISITOR_COOKIE = "ew_vid";
const VISITOR_DAYS = 365;

export function newVisitorId(): string {
  return randomBytes(16).toString("hex");
}

export function visitorCookieOptions(id: string) {
  return {
    name: VISITOR_COOKIE,
    value: id,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: VISITOR_DAYS * 24 * 60 * 60,
  };
}
