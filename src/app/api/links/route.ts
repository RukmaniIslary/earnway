/**
 * POST /api/links — create a new short link
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { generateCode, normalizeDestination, validateAlias } from "@/lib/links";
import { getSessionUser } from "@/lib/session";

const createSchema = z.object({
  destination: z.string().trim().min(1).max(2048),
  alias: z.string().trim().max(32).optional().default(""),
  plan: z.enum(["STANDARD", "PRO"]).default("STANDARD"),
  title: z.string().trim().max(120).optional().default(""),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, message: "Not authenticated." }, { status: 401 });
  }
  if (user.banned) {
    return NextResponse.json({ ok: false, message: "Account suspended." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON." }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input." },
      { status: 400 },
    );
  }

  const { destination: rawDest, alias, plan, title } = parsed.data;

  const destination = normalizeDestination(rawDest);
  if (!destination) {
    return NextResponse.json(
      { ok: false, message: "Destination must be a valid http or https URL." },
      { status: 400 },
    );
  }

  // Validate custom alias if provided
  if (alias) {
    const aliasError = validateAlias(alias);
    if (aliasError) {
      return NextResponse.json({ ok: false, message: aliasError }, { status: 400 });
    }
    const existing = await db.orm.public.Link.where({ code: alias }).first();
    if (existing) {
      return NextResponse.json(
        { ok: false, message: "That alias is already taken. Choose a different one." },
        { status: 409 },
      );
    }
  }

  // Generate a unique random code if no alias
  let code = alias || generateCode();
  if (!alias) {
    // Retry up to 5 times on collision (extremely rare with 7-char codes)
    for (let i = 0; i < 5; i++) {
      const exists = await db.orm.public.Link.where({ code }).first();
      if (!exists) break;
      code = generateCode();
    }
  }

  try {
    const link = await db.orm.public.Link.create({
      ownerId: user.id,
      code,
      destination,
      title: title || null,
      plan,
    });

    return NextResponse.json({ ok: true, link });
  } catch (error) {
    // Unique constraint violation on code
    const sqlState = (error as { sqlState?: string }).sqlState;
    if (sqlState === "23505") {
      return NextResponse.json(
        { ok: false, message: "That alias is already taken." },
        { status: 409 },
      );
    }
    console.error("Link creation error:", error);
    return NextResponse.json(
      { ok: false, message: "Could not create the link. Try again." },
      { status: 500 },
    );
  }
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, message: "Not authenticated." }, { status: 401 });
  }

  const links = await db.orm.public.Link
    .where({ ownerId: user.id })
    .orderBy((l) => l.createdAt.desc())
    .all();

  return NextResponse.json({ ok: true, links });
}
