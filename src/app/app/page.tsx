import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { AppShell } from "@/components/app-shell";

export const instant = false;

export default async function AppPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const [links, withdrawals, ledger, settings] = await Promise.all([
    db.orm.public.Link
      .where({ ownerId: user.id })
      .orderBy((l) => l.createdAt.desc())
      .all(),
    db.orm.public.Withdrawal
      .where({ userId: user.id })
      .orderBy((w) => w.requestedAt.desc())
      .limit(20)
      .all(),
    db.orm.public.LedgerEntry
      .where({ userId: user.id })
      .orderBy((l) => l.createdAt.desc())
      .limit(30)
      .all(),
    db.orm.public.Settings.where({ id: 1 }).first(),
  ]);

  const appUrl =
    (process.env["NEXT_PUBLIC_APP_URL"] ?? "https://earnway.site").replace(/\/$/, "");

  return (
    <AppShell
      user={{
        id: user.id,
        telegramId: user.telegramId,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        photoUrl: user.photoUrl,
        role: user.role,
        balanceUsd: Number(user.balanceUsd),
        pendingUsd: Number(user.pendingUsd),
        lifetimeUsd: Number(user.lifetimeUsd),
        savedUpiId: user.savedUpiId,
        trafficSource: user.trafficSource,
        platformLink: user.platformLink,
        contactInfo: user.contactInfo,
      }}
      links={links.map((l) => ({
        id: l.id,
        code: l.code,
        destination: l.destination,
        title: l.title,
        plan: l.plan,
        disabled: l.disabled,
        viewsTotal: l.viewsTotal,
        viewsValid: l.viewsValid,
        createdAt: l.createdAt.toISOString(),
      }))}
      withdrawals={withdrawals.map((w) => ({
        id: w.id,
        amountUsd: Number(w.amountUsd),
        amountInr: Number(w.amountInr),
        rateUsdInr: Number(w.rateUsdInr),
        upiId: w.upiId,
        status: w.status,
        requestedAt: w.requestedAt.toISOString(),
      }))}
      ledger={ledger.map((l) => ({
        id: l.id,
        type: l.type,
        amountUsd: Number(l.amountUsd),
        note: l.note,
        createdAt: l.createdAt.toISOString(),
      }))}
      settings={{
        minWithdrawUsd: Number(settings?.minWithdrawUsd ?? 5),
        usdInrRate: Number(settings?.usdInrRate ?? 83),
        countdownSeconds: settings?.countdownSeconds ?? 8,
        cpmStandardEstimateUsd: Number(settings?.cpmStandardEstimateUsd ?? 1.2),
        cpmProEstimateUsd: Number(settings?.cpmProEstimateUsd ?? 2.4),
      }}
      appUrl={appUrl}
    />
  );
}
