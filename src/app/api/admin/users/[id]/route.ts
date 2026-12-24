/**
 * PATCH /api/admin/users/[id]
 * Ban/unban a user or change their role.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

const schema = z.object({
  banned:    z.boolean().optional(),
  role:      z.enum(["USER", "ADMIN"]).optional(),
  banReason: z.string().trim().max(500).nullable().optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ ok: false, message: "Forbidden." }, { status: 403 });
  }

  const { id } = await params;
  if (id === admin.id) {
    return NextResponse.json(
      { ok: false, message: "Cannot modify your own account." },
      { status: 400 },
    );
  }

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid." },
      { status: 400 },
    );
  }

  const { banned, role, banReason } = parsed.data;

  if (banned === undefined && role === undefined && banReason === undefined) {
    return NextResponse.json({ ok: false, message: "Nothing to update." }, { status: 400 });
  }

  const updated = await db.orm.public.User
    .where({ id })
    .updateFirst({
      ...(banned    !== undefined ? { banned }                        : {}),
      ...(role      !== undefined ? { role }                         : {}),
      ...(banReason !== undefined ? { banReason: banReason ?? null } : {}),
    });

  if (!updated) {
    return NextResponse.json({ ok: false, message: "User not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
