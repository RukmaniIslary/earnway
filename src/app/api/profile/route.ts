import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

const schema = z.object({
  upiId:         z.string().trim().max(254).optional().default(""),
  trafficSource: z.string().trim().max(64).optional().default(""),
  platformLink:  z.string().trim().max(500).optional().default(""),
  contactInfo:   z.string().trim().max(254).optional().default(""),
});

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, message: "Not authenticated." }, { status: 401 });
  }

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: parsed.error.issues[0]?.message ?? "Invalid." }, { status: 400 });
  }

  const { upiId, trafficSource, platformLink, contactInfo } = parsed.data;

  await db.orm.public.User
    .where({ id: user.id })
    .updateFirst({
      savedUpiId:    upiId        || null,
      trafficSource: trafficSource || null,
      platformLink:  platformLink  || null,
      contactInfo:   contactInfo   || null,
    });

  return NextResponse.json({ ok: true });
}
