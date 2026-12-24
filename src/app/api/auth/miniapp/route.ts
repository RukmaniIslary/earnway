/**
 * POST /api/auth/miniapp
 *
 * Receives window.Telegram.WebApp.initData from the client,
 * verifies it, upserts the User row, creates a session and
 * sets the session cookie — same as /api/auth/telegram but
 * for the Mini App flow (no button click required).
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { getClientIp, hashIp } from "@/lib/ip";
import { createSession, sessionCookieOptions } from "@/lib/session";
import { verifyMiniAppData } from "@/lib/telegram-miniapp";
import { BigNumber } from "@prisma/orm-postgres/runtime";

const money = (v: string | number) => new BigNumber(String(v));

const schema = z.object({
  initData: z.string().min(1),
});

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

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Missing initData." }, { status: 400 });
  }

  const result = verifyMiniAppData(parsed.data.initData, botToken);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, message: `Verification failed: ${result.reason}` },
      { status: 401 },
    );
  }

  const { user: tgUser } = result;
  const telegramId = String(tgUser.id);
  const adminIds   = getAdminIds();
  const isAdmin    = adminIds.includes(telegramId);

  const user = await db.orm.public.User.upsert({
    create: {
      telegramId,
      username:    tgUser.username   ?? null,
      firstName:   tgUser.first_name || null,
      lastName:    tgUser.last_name  ?? null,
      photoUrl:    tgUser.photo_url  ?? null,
      role:        isAdmin ? "ADMIN" : "USER",
      balanceUsd:  money("0"),
      pendingUsd:  money("0"),
      lifetimeUsd: money("0"),
    },
    update: {
      username:  tgUser.username   ?? null,
      firstName: tgUser.first_name || null,
      lastName:  tgUser.last_name  ?? null,
      photoUrl:  tgUser.photo_url  ?? null,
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

  const ipSecret  = process.env["IP_HASH_SECRET"] ?? "";
  const clientIp  = getClientIp(new Headers(request.headers)) ?? "0.0.0.0";
  const ipHash    = clientIp && ipSecret ? hashIp(clientIp, ipSecret) : null;

  const token = await createSession(user.id, ipHash);
  const jar   = await cookies();
  jar.set(sessionCookieOptions(token));

  const redirectTo = user.role === "ADMIN" ? "/admin" : "/app";
  return NextResponse.json({ ok: true, redirectTo });
}
