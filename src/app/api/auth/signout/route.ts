import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { clearCookieOptions, deleteSession } from "@/lib/session";

export async function POST() {
  await deleteSession();
  const jar = await cookies();
  jar.set(clearCookieOptions());
  return NextResponse.json({ ok: true });
}
