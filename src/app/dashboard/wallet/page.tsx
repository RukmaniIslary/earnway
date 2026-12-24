import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatUsd } from "@/lib/money";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Wallet" };
export const instant = false;

export default async function WalletPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const withdrawals = await db.orm.public.Withdrawal
    .where({ userId: user.id })
    .orderBy((w) => w.requestedAt.desc())
    .limit(20)
    .all();

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Wallet</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your balance, pending earnings and withdrawal history.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardDescription>Available balance</CardDescription>
            <CardTitle className="text-3xl tabular-nums">
              {formatUsd(String(user.balanceUsd))}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              UPI withdrawal requests arrive in Stage 5. Minimum withdrawal is $5.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Pending review</CardDescription>
            <CardTitle className="text-3xl tabular-nums">
              {formatUsd(String(user.pendingUsd))}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              New earnings are held for review before they move to your balance.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Withdrawal history</CardTitle>
          <CardDescription>
            Your last 20 withdrawal requests.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {withdrawals.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No withdrawals yet.
            </p>
          ) : (
            <div className="divide-y">
              {withdrawals.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <div>
                    <p className="font-medium tabular-nums">
                      {formatUsd(String(w.amountUsd))}
                      <span className="ml-2 text-muted-foreground font-normal">
                        → ₹{Number(w.amountInr).toFixed(2)}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">{w.upiId}</p>
                  </div>
                  <div className="text-right">
                    <span
                      className={
                        "rounded-full px-2 py-0.5 text-xs font-medium " +
                        (w.status === "PAID"
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : w.status === "REJECTED"
                            ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                            : "bg-muted text-muted-foreground")
                      }
                    >
                      {w.status.charAt(0) + w.status.slice(1).toLowerCase()}
                    </span>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {new Date(w.requestedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
