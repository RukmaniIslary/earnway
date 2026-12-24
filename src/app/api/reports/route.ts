import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const reportSchema = z.object({
  shortLink: z.string().trim().min(3).max(2048),
  category: z.enum([
    "PHISHING",
    "MALWARE",
    "ADULT_CONTENT",
    "SPAM",
    "COPYRIGHT",
    "OTHER",
  ]),
  destination: z.string().trim().max(2048).optional().default(""),
  details: z.string().trim().min(20).max(2000),
  contact: z
    .string()
    .trim()
    .max(254)
    .optional()
    .default("")
    .refine((v) => v === "" || /.+@.+\..+/.test(v), {
      message: "Contact must be an email address",
    }),
});

function codeFromInput(input: string): string {
  const trimmed = input.trim();
  const withoutScheme = trimmed.replace(/^https?:\/\//i, "");
  const segments = withoutScheme.split("/").filter(Boolean);
  const code = segments.length > 1 ? segments[segments.length - 1] : segments[0];
  return code?.split(/[?#]/)[0] ?? "";
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "The request body must be JSON." },
      { status: 400 },
    );
  }

  const parsed = reportSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Invalid report.",
      },
      { status: 400 },
    );
  }

  const { shortLink, category, destination, details, contact } = parsed.data;
  const code = codeFromInput(shortLink);

  try {
    const link = code
      ? await db.orm.public.Link.where({ code }).select("id", "destination").first()
      : null;

    await db.orm.public.AbuseReport.create({
      linkId: link?.id ?? null,
      shortCode: code || shortLink.slice(0, 254),
      destination: destination || link?.destination || null,
      category,
      details,
      reporterContact: contact || null,
    });

    return NextResponse.json({ ok: true, message: "Report recorded." });
  } catch {
    return NextResponse.json(
      { ok: false, message: "The report could not be stored. Try again later." },
      { status: 500 },
    );
  }
}
