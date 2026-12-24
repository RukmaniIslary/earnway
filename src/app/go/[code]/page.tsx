import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { VISITOR_COOKIE } from "@/lib/visitor";
import { AdPageClient } from "@/components/ad-page-client";

export const metadata: Metadata = { title: "Please wait" };
export const instant = false;

type Props = { params: Promise<{ code: string }> };

export default async function AdPage1({ params }: Props) {
  const { code } = await params;

  const link = await db.orm.public.Link.where({ code })
    .select("id", "destination", "plan", "disabled", "title")
    .first();

  if (!link) notFound();
  if (link.disabled) redirect(`/link-disabled?code=${code}`);

  const jar        = await cookies();
  const visitorId  = jar.get(VISITOR_COOKIE)?.value ?? "";
  const settings   = await db.orm.public.Settings.where({ id: 1 })
    .select("countdownSeconds").first();
  const countdown  = settings?.countdownSeconds ?? 8;
  const nextUrl    = link.plan === "PRO" ? `/go/${code}/2` : link.destination;

  return (
    <AdPageClient
      code={code}
      linkId={link.id}
      visitorId={visitorId}
      destination={link.destination}
      nextUrl={nextUrl}
      isPro={link.plan === "PRO"}
      pageNumber={1}
      countdown={countdown}
      title={link.title ?? undefined}
      monetagZoneId={process.env["NEXT_PUBLIC_MONETAG_ZONE_ID"] ?? ""}
      monetagSdkId={process.env["NEXT_PUBLIC_MONETAG_SDK_ID"] ?? ""}
    />
  );
}
