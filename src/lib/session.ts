/**
 * Session management.
 *
 * Sessions are stored in the database (Session table).
 * The browser holds a signed, HttpOnly cookie whose value is
 * HMAC-SHA256(SESSION_SECRET, sessionId) so the raw session id
 * is never on disk or in a cookie.
 *
 * Token in cookie  : <sessionId>.<hmac>
 * Stored in DB     : SHA-256 of the full token string (tokenHash)
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/db";

const COOKIE_NAME = "ew_session";
const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

function getSecret(): string {
  const s = process.env["SESSION_SECRET"];
  if (!s) throw new Error("SESSION_SECRET is not set");
  return s;
}

function signToken(id: string, secret: string): string {
  const mac = createHmac("sha256", secret).update(id).digest("hex");
  return `${id}.${mac}`;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function verifyToken(token: string, secret: string): string | null {
  const dot = token.lastIndexOf(".");
  if (dot === -1) return null;
  const id = token.slice(0, dot);
  const mac = token.slice(dot + 1);
  const expected = createHmac("sha256", secret).update(id).digest("hex");
  const macBuf = Buffer.from(mac, "hex");
  const expBuf = Buffer.from(expected, "hex");
  if (macBuf.length !== expBuf.length || !timingSafeEqual(macBuf, expBuf)) {
    return null;
  }
  return id;
}

export async function createSession(
  userId: string,
  ipHash: string | null,
): Promise<string> {
  const secret = getSecret();
  const id = randomBytes(32).toString("hex");
  const token = signToken(id, secret);
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_MS);

  await db.orm.public.Session.create({
    userId,
    tokenHash,
    ipHash,
    expiresAt,
  });

  return token;
}

export async function getSession() {
  const jar = await cookies();
  const raw = jar.get(COOKIE_NAME)?.value;
  if (!raw) return null;

  let secret: string;
  try {
    secret = getSecret();
  } catch {
    return null;
  }

  const id = verifyToken(raw, secret);
  if (!id) return null;

  const tokenHash = hashToken(raw);

  const session = await db.orm.public.Session
    .where({ tokenHash })
    .select("id", "userId", "expiresAt")
    .first();

  if (!session) return null;
  if (session.expiresAt < new Date()) {
    await db.orm.public.Session.where({ tokenHash }).deleteFirst();
    return null;
  }

  return session;
}

export async function getSessionUser() {
  const session = await getSession();
  if (!session) return null;

  const user = await db.orm.public.User
    .where({ id: session.userId })
    .select("id", "telegramId", "username", "firstName", "lastName", "photoUrl", "role", "banned", "balanceUsd", "pendingUsd", "lifetimeUsd", "savedUpiId", "trafficSource", "platformLink", "contactInfo")
    .first();

  if (!user || user.banned) return null;
  return user;
}

export async function deleteSession(): Promise<void> {
  const jar = await cookies();
  const raw = jar.get(COOKIE_NAME)?.value;
  if (!raw) return;

  let secret: string;
  try {
    secret = getSecret();
  } catch {
    return;
  }

  const id = verifyToken(raw, secret);
  if (!id) return;

  const tokenHash = hashToken(raw);
  await db.orm.public.Session.where({ tokenHash }).deleteFirst();
}

function cookieDomain(): string | undefined {
  const appUrl = process.env["NEXT_PUBLIC_APP_URL"] ?? "";
  try {
    const host = new URL(appUrl).hostname;
    // Share cookie across subdomains (e.g. earnway.site and admin.earnway.site)
    // Only set domain when it is a real domain, not localhost
    if (host && host !== "localhost" && !host.includes("127.0.0.1")) {
      return `.${host.replace(/^www\./, "")}`;
    }
  } catch { /* ignore */ }
  return undefined;
}

export function sessionCookieOptions(token: string) {
  const domain = cookieDomain();
  return {
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
    ...(domain ? { domain } : {}),
  };
}

export function clearCookieOptions() {
  const domain = cookieDomain();
  return {
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
    ...(domain ? { domain } : {}),
  };
}
