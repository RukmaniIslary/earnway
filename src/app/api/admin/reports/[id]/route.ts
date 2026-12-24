/**
 * PATCH /api/admin/reports/[id] — update report status
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

const schema = z.object({
  status: z.enum(["OPEN", "REVIEWING", "RESOLVED", "DISMISSED"]),
  adminNote: z.string().trim().max(500).optional().default(""),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  const { id } = await params;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });

  await db.orm.public.AbuseReport
    .where({ id })
    .updateFirst({
      status: parsed.data.status,
      adminNote: parsed.data.adminNote || null,
      resolvedAt: ["RESOLVED", "DISMISSED"].includes(parsed.data.status) ? new Date() : null,
    });

  return NextResponse.json({ ok: true });
}
