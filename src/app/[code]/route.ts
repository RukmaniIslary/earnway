/**
 * GET /:code
 *
 * Entry point for every short link. Performs safety checks and
 * redirects to the first ad page (or directly to the destination
 * if the link is disabled or the visitor is a known bot).
 */
import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { isBot } from "@/lib/bot-detection";
import { getClientIp, hashIp, hashUserAgent } from "@/lib/ip";
import { newVisitorId, VISITOR_COOKIE, visitorCookieOptions } from "@/lib/visitor";

const IP_SECRET = () => process.env["IP_HASH_SECRET"] ?? "";

type Params = { params: Promise<{ code: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const { code } = await params;

  // Look up the link
  const link = await db.orm.public.Link.where({ code }).first();
  if (!link) {
    return NextResponse.redirect(new URL("/not-found-link", request.url));
  }

  // Disabled links skip the ad page entirely
  if (link.disabled) {
    return NextResponse.redirect(new URL(`/link-disabled?code=${code}`, request.url));
  }

  const ua = request.headers.get("user-agent") ?? "";
  const clientIp = getClientIp(new Headers(request.headers)) ?? "0.0.0.0";
  const ipHash = hashIp(clientIp, IP_SECRET());
  const uaHash = ua ? hashUserAgent(ua, IP_SECRET()) : null;

  // Bots go straight to destination — no ad, no earning
  if (isBot(ua)) {
    await db.orm.public.View.create({
      linkId: link.id,
      visitorId: `bot_${ipHash.slice(0, 16)}_${Date.now()}`,
      ipHash,
      userAgentHash: uaHash,
      outcome: "BOT_SIGNATURE",
      counted: false,
      reason: "Bot user agent",
    }).catch(() => undefined);
    return NextResponse.redirect(link.destination);
  }

  // Assign or read visitor id cookie
  const jar = await cookies();
  let visitorId = jar.get(VISITOR_COOKIE)?.value ?? "";
  const isNewVisitor = !visitorId;
  if (!visitorId) visitorId = newVisitorId();

  const response = NextResponse.redirect(
    new URL(`/go/${code}`, request.url),
  );

  if (isNewVisitor) {
    response.cookies.set(visitorCookieOptions(visitorId));
  }

  // Store the view attempt — outcome resolved by /api/views/complete
  // Use upsert so refreshing the ad page doesn't create duplicate rows
  await db.orm.public.View.upsert({
    create: {
      linkId: link.id,
      visitorId,
      ipHash,
      userAgentHash: uaHash,
      outcome: "PENDING",
      counted: false,
    },
    update: {},
    conflictOn: ["linkId", "visitorId"],
  }).catch(() => undefined);

  return response;
}
