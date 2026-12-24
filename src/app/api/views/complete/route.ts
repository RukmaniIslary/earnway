/**
 * POST /api/views/complete
 *
 * Called by the ad page client after the countdown finishes.
 * Applies fraud checks and marks the view counted or records why it was not.
 *
 * Checks in order:
 * 1. Countdown completed (elapsed >= countdownSeconds)
 * 2. Link exists and is enabled
 * 3. Self-view (visitor is the link owner)
 * 4. Per-visitor daily limit
 * 5. Per-IP daily limit
 * 6. Link-owner daily view cap
 *
 * The visitor always receives the destination — these checks only affect earning.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getClientIp, hashIp } from "@/lib/ip";
import { getSessionUser } from "@/lib/session";

type ViewOutcome =
  | "PENDING"
  | "COUNTED"
  | "REPEAT_VIEW"
  | "SELF_VIEW"
  | "VISITOR_LIMIT"
  | "IP_LIMIT"
  | "USER_DAILY_LIMIT"
  | "BOT_SIGNATURE"
  | "PROXY_OR_VPN"
  | "LINK_DISABLED"
  | "LINK_MISSING";

const schema = z.object({
  linkId: z.string().min(1),
  visitorId: z.string().min(1),
  elapsed: z.number().int().min(0),
  pageNumber: z.number().int().min(1).max(2),
});

function todayStart(): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

async function recordOutcome(
  linkId: string,
  visitorId: string,
  outcome: ViewOutcome,
  reason: string,
) {
  await db.orm.public.View
    .where({ linkId, visitorId })
    .updateFirst({ outcome, reason })
    .catch(() => undefined);
}

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const { linkId, visitorId, elapsed, pageNumber: _pageNumber } = parsed.data;

  const [settings, link] = await Promise.all([
    db.orm.public.Settings.where({ id: 1 }).first(),
    db.orm.public.Link
      .where({ id: linkId })
      .select("id", "ownerId", "destination", "disabled")
      .first(),
  ]);

  if (!link) return NextResponse.json({ ok: false, reason: "LINK_MISSING" });
  if (link.disabled) {
    await recordOutcome(linkId, visitorId, "LINK_DISABLED", "Link disabled");
    return NextResponse.json({ ok: false, reason: "LINK_DISABLED" });
  }

  const countdownSeconds = settings?.countdownSeconds ?? 8;
  const perVisitorDaily = settings?.perVisitorDailyViews ?? 5;
  const perIpDaily = settings?.perIpDailyViews ?? 15;
  const userDailyLimit = settings?.userDailyViewLimit ?? 200;

  if (elapsed < countdownSeconds) {
    await recordOutcome(linkId, visitorId, "PENDING", "Countdown not completed");
    return NextResponse.json({ ok: false, reason: "COUNTDOWN" });
  }

  const ipSecret = process.env["IP_HASH_SECRET"] ?? "";
  const clientIp = getClientIp(new Headers(request.headers)) ?? "0.0.0.0";
  const ipHash = hashIp(clientIp, ipSecret);

  // Self-view check
  const sessionUser = await getSessionUser().catch(() => null);
  if (sessionUser && sessionUser.id === link.ownerId) {
    await recordOutcome(linkId, visitorId, "SELF_VIEW", "Link owner");
    return NextResponse.json({ ok: false, reason: "SELF_VIEW" });
  }

  const dayStart = todayStart();

  // Per-visitor daily limit for this link
  const visitorCount = await db.orm.public.View
    .where({ linkId, visitorId, counted: true })
    .where((v) => v.createdAt.gte(dayStart))
    .aggregate((a) => ({ n: a.count() }));

  if (visitorCount.n >= perVisitorDaily) {
    await recordOutcome(linkId, visitorId, "VISITOR_LIMIT", `Visitor daily limit (${perVisitorDaily})`);
    return NextResponse.json({ ok: false, reason: "VISITOR_LIMIT" });
  }

  // Per-IP daily limit across all links
  const ipCount = await db.orm.public.View
    .where({ ipHash, counted: true })
    .where((v) => v.createdAt.gte(dayStart))
    .aggregate((a) => ({ n: a.count() }));

  if (ipCount.n >= perIpDaily) {
    await recordOutcome(linkId, visitorId, "IP_LIMIT", `IP daily limit (${perIpDaily})`);
    return NextResponse.json({ ok: false, reason: "IP_LIMIT" });
  }

  // Owner's daily counted view cap across all their links
  const ownerLinks = await db.orm.public.Link
    .where({ ownerId: link.ownerId })
    .select("id")
    .all();
  const ownerLinkIds = ownerLinks.map((l) => l.id);

  if (ownerLinkIds.length > 0) {
    const ownerCount = await db.orm.public.View
      .where((v) => v.linkId.in(ownerLinkIds))
      .where({ counted: true })
      .where((v) => v.createdAt.gte(dayStart))
      .aggregate((a) => ({ n: a.count() }));

    if (ownerCount.n >= userDailyLimit) {
      await recordOutcome(linkId, visitorId, "USER_DAILY_LIMIT", `Owner daily limit (${userDailyLimit})`);
      return NextResponse.json({ ok: false, reason: "USER_DAILY_LIMIT" });
    }
  }

  // All checks passed — count the view atomically
  await db.transaction(async (tx) => {
    await tx.orm.public.View
      .where({ linkId, visitorId })
      .updateFirst({ outcome: "COUNTED", counted: true, ipHash, reason: null });

    await tx.orm.public.Link
      .where({ id: linkId })
      .updateFirst((l, { fns }) => ({
        viewsTotal: fns.add(l.viewsTotal, 1),
        viewsValid: fns.add(l.viewsValid, 1),
      }));
  });

  return NextResponse.json({ ok: true, reason: "COUNTED" });
}
