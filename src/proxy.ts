/**
 * Proxy middleware — route guards and domain restriction.
 *
 * Runs in the Edge runtime (no node:crypto — uses Web Crypto API).
 *
 * Domain rules:
 * - /admin and /admin/* are only accessible from ADMIN_DOMAIN
 *   (e.g. admin.earnway.site). Requests from any other host get a 404.
 * - If ADMIN_DOMAIN is not set, the check is skipped (dev fallback).
 *
 * Auth rules:
 * - /dashboard/* requires a valid session cookie.
 * - /admin/* requires a valid session cookie AND the correct host.
 * - /login redirects to /dashboard if already signed in.
 *
 * Full session validation (DB lookup) runs inside each layout via
 * getSessionUser(). The proxy only checks the HMAC signature.
 */
import { NextResponse, type NextRequest } from "next/server";

const COOKIE_NAME = "ew_session";

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

async function cookieLooksValid(raw: string, secret: string): Promise<boolean> {
  const dot = raw.lastIndexOf(".");
  if (dot === -1) return false;
  const id = raw.slice(0, dot);
  const mac = raw.slice(dot + 1);
  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(id));
    const expected = Array.from(new Uint8Array(sigBuf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    return timingSafeEqual(hexToBytes(mac), hexToBytes(expected));
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, hostname } = request.nextUrl;
  const secret      = process.env["SESSION_SECRET"] ?? "";
  const adminDomain = process.env["ADMIN_DOMAIN"] ?? "";
  const raw         = request.cookies.get(COOKIE_NAME)?.value ?? "";

  // --- Domain restriction for /admin ---
  if (pathname.startsWith("/admin")) {
    if (adminDomain && hostname !== adminDomain) {
      // Return a plain 404 — do not reveal that an admin panel exists
      return new NextResponse(null, { status: 404 });
    }
  }

  const hasValidCookie =
    !!raw && !!secret && (await cookieLooksValid(raw, secret));

  // Redirect authenticated users away from /login
  if (pathname === "/login" && hasValidCookie) {
    // If accessed from the admin domain, redirect to /admin
    if (adminDomain && hostname === adminDomain) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Protect /dashboard and /admin — redirect to login if no valid cookie
  if (
    (pathname.startsWith("/dashboard") || pathname.startsWith("/admin")) &&
    !hasValidCookie
  ) {
    // Build the login URL on the correct domain
    const loginBase = adminDomain && pathname.startsWith("/admin")
      ? `https://${adminDomain}`
      : new URL("/", request.url).origin;
    const loginUrl = new URL("/login", loginBase);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/dashboard/:path*", "/admin/:path*"],
};
