/**
 * PATCH /api/admin/links/[code] — disable/enable any link
 * DELETE /api/admin/links/[code] — delete any link
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

const schema = z.object({
  disabled: z.boolean().optional(),
});

type Params = { params: Promise<{ code: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  const { code } = await params;
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });

  if (parsed.data.disabled !== undefined) {
    await db.orm.public.Link
      .where({ code })
      .updateFirst({ disabled: parsed.data.disabled });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: Params) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  const { code } = await params;
  await db.orm.public.Link.where({ code }).deleteFirst();
  return NextResponse.json({ ok: true });
}
