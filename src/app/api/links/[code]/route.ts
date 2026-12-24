/**
 * PATCH /api/links/[code] — toggle disabled / update title
 * DELETE /api/links/[code] — delete a link
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

const patchSchema = z.object({
  disabled: z.boolean().optional(),
  title: z.string().trim().max(120).optional(),
});

type Params = { params: Promise<{ code: string }> };

async function getOwnedLink(code: string, userId: string) {
  return db.orm.public.Link
    .where({ code, ownerId: userId })
    .first();
}

export async function PATCH(request: Request, { params }: Params) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, message: "Not authenticated." }, { status: 401 });

  const { code } = await params;
  const link = await getOwnedLink(code, user.id);
  if (!link) return NextResponse.json({ ok: false, message: "Link not found." }, { status: 404 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON." }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  }

  const updated = await db.orm.public.Link
    .where({ code, ownerId: user.id })
    .updateFirst({
      ...(parsed.data.disabled !== undefined ? { disabled: parsed.data.disabled } : {}),
      ...(parsed.data.title !== undefined ? { title: parsed.data.title || null } : {}),
    });

  return NextResponse.json({ ok: true, link: updated });
}

export async function DELETE(_req: Request, { params }: Params) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, message: "Not authenticated." }, { status: 401 });

  const { code } = await params;
  const link = await getOwnedLink(code, user.id);
  if (!link) return NextResponse.json({ ok: false, message: "Link not found." }, { status: 404 });

  await db.orm.public.Link.where({ code, ownerId: user.id }).deleteFirst();
  return NextResponse.json({ ok: true });
}
