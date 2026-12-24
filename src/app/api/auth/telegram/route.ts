/**
 * POST /api/auth/telegram
 *
 * Receives the Telegram Login Widget callback data, verifies the HMAC
 * signature, upserts the User row, creates a session, and sets the
 * session cookie. Returns JSON so the client widget callback can redirect.
 */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { getClientIp, hashIp } from "@/lib/ip";
import { createSession, sessionCookieOptions } from "@/lib/session";
import { verifyTelegramPayload } from "@/lib/telegram-auth";
import { BigNumber } from "@prisma/orm-postgres/runtime";

const money = (v: string | number) => new BigNumber(v);

function getAdminIds(): string[] {
  return (process.env["ADMIN_TELEGRAM_IDS"] ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function POST(request: Request) {
  const botToken = process.env["TELEGRAM_BOT_TOKEN"];
  if (!botToken) {
    return NextResponse.json(
      { ok: false, message: "Auth is not configured." },
      { status: 503 },
    );
  }

  let body: Record<string, string>;
  try {
    body = (await request.json()) as Record<string, string>;
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid request body." },
      { status: 400 },
    );
  }

  const result = verifyTelegramPayload(body, botToken);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, message: `Telegram verification failed: ${result.reason}` },
      { status: 401 },
    );
  }

  const { user: tgUser } = result;
  const telegramId = String(tgUser.id);
  const adminIds = getAdminIds();
  const isAdmin = adminIds.includes(telegramId);

  // Upsert the user row
  const user = await db.orm.public.User.upsert({
    create: {
      telegramId,
      username: tgUser.username ?? null,
      firstName: tgUser.first_name || null,
      lastName: tgUser.last_name ?? null,
      photoUrl: tgUser.photo_url ?? null,
      role: isAdmin ? "ADMIN" : "USER",
      balanceUsd: money("0"),
      pendingUsd: money("0"),
      lifetimeUsd: money("0"),
    },
    update: {
      username: tgUser.username ?? null,
      firstName: tgUser.first_name || null,
      lastName: tgUser.last_name ?? null,
      photoUrl: tgUser.photo_url ?? null,
      // Promote to admin if the id appears in ADMIN_TELEGRAM_IDS
      ...(isAdmin ? { role: "ADMIN" as const } : {}),
    },
    conflictOn: ["telegramId"],
  });

  if (user.banned) {
    return NextResponse.json(
      { ok: false, message: "This account has been suspended." },
      { status: 403 },
    );
  }

  // Hash the client IP for the session record
  const ipSecret = process.env["IP_HASH_SECRET"] ?? "";
  const clientIp = getClientIp(new Headers(request.headers));
  const ipHash = clientIp && ipSecret ? hashIp(clientIp, ipSecret) : null;

  const token = await createSession(user.id, ipHash);

  const jar = await cookies();
  jar.set(sessionCookieOptions(token));

  const redirectTo = user.role === "ADMIN" ? "/admin" : "/dashboard";
  return NextResponse.json({ ok: true, redirectTo });
}
