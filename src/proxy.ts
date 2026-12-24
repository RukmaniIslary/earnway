/**
 * Proxy middleware — route guards.
 *
 * Runs in the Edge runtime so we cannot use node:crypto.
 * We use the Web Crypto API (SubtleCrypto) instead.
 *
 * /dashboard and /dashboard/* require an authenticated user.
 * /admin and /admin/* require role === ADMIN.
 * /login redirects to /dashboard if already signed in.
 *
 * Full session validation (DB lookup) cannot run in the Edge runtime,
 * so the middleware only checks that the cookie is present and the
 * HMAC signature is structurally valid. The actual DB-backed session
 * check happens inside each protected layout via getSessionUser().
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
  const { pathname } = request.nextUrl;
  const secret = process.env["SESSION_SECRET"] ?? "";
  const raw = request.cookies.get(COOKIE_NAME)?.value ?? "";
  const hasValidCookie =
    !!raw && !!secret && (await cookieLooksValid(raw, secret));

  // Redirect already-authenticated users away from /login
  if (pathname === "/login" && hasValidCookie) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Protect /dashboard and /admin
  if (
    (pathname.startsWith("/dashboard") || pathname.startsWith("/admin")) &&
    !hasValidCookie
  ) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/dashboard/:path*", "/admin/:path*"],
};
