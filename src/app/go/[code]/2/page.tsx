/**
 * Ad page 2 — shown only for Pro links.
 */
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { VISITOR_COOKIE } from "@/lib/visitor";
import { AdPageClient } from "@/components/ad-page-client";

export const metadata: Metadata = { title: "Please wait" };
export const instant = false;

type Props = { params: Promise<{ code: string }> };

export default async function AdPage2({ params }: Props) {
  const { code } = await params;

  const link = await db.orm.public.Link.where({ code })
    .select("id", "destination", "plan", "disabled", "title")
    .first();

  if (!link) notFound();
  if (link.disabled) redirect(`/link-disabled?code=${code}`);
  // Page 2 is Pro-only — if someone navigates here with a Standard link, skip to destination
  if (link.plan !== "PRO") redirect(link.destination);

  const jar = await cookies();
  const visitorId = jar.get(VISITOR_COOKIE)?.value ?? "";

  const settings = await db.orm.public.Settings.where({ id: 1 })
    .select("countdownSeconds")
    .first();
  const countdown = settings?.countdownSeconds ?? 8;

  return (
    <AdPageClient
      code={code}
      linkId={link.id}
      visitorId={visitorId}
      destination={link.destination}
      nextUrl={link.destination}
      isPro={true}
      pageNumber={2}
      countdown={countdown}
      title={link.title ?? undefined}
      vignettTagUrl={process.env["NEXT_PUBLIC_MONETAG_VIGNETTE_TAG_URL"] ?? ""}
      inPagePushTagUrl={process.env["NEXT_PUBLIC_MONETAG_IN_PAGE_PUSH_TAG_URL"] ?? ""}
    />
  );
}
