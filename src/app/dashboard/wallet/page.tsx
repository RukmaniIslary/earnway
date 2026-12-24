import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { WalletClient } from "@/components/wallet-client";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Wallet" };
export const instant = false;

export default async function WalletPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const [settings, withdrawals, ledger] = await Promise.all([
    db.orm.public.Settings.where({ id: 1 }).first(),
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
  ]);

  const minWithdrawUsd = Number(settings?.minWithdrawUsd ?? 5);
  const usdInrRate     = Number(settings?.usdInrRate ?? 83);
  const balanceUsd     = Number(user.balanceUsd);
  const pendingUsd     = Number(user.pendingUsd);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Wallet</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Balance, pending earnings and withdrawal history.
        </p>
      </div>

      <WalletClient
        balanceUsd={balanceUsd}
        pendingUsd={pendingUsd}
        minWithdrawUsd={minWithdrawUsd}
        usdInrRate={usdInrRate}
        withdrawals={withdrawals.map((w) => ({
          id: w.id,
          amountUsd: Number(w.amountUsd),
          amountInr: Number(w.amountInr),
          upiId: w.upiId,
          status: w.status,
          requestedAt: w.requestedAt.toISOString(),
          processedAt: w.processedAt?.toISOString() ?? null,
        }))}
        ledger={ledger.map((l) => ({
          id: l.id,
          type: l.type,
          amountUsd: Number(l.amountUsd),
          balanceAfterUsd: Number(l.balanceAfterUsd),
          note: l.note,
          createdAt: l.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
