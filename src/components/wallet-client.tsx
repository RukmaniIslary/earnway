"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WithdrawalForm } from "@/components/withdrawal-form";
import { formatUsd } from "@/lib/money";
import { Badge } from "@/components/ui/badge";

type Withdrawal = {
  id: string;
  amountUsd: number;
  amountInr: number;
  upiId: string;
  status: string;
  requestedAt: string;
  processedAt: string | null;
};

type LedgerEntry = {
  id: string;
  type: string;
  amountUsd: number;
  balanceAfterUsd: number;
  note: string | null;
  createdAt: string;
};

type Props = {
  balanceUsd: number;
  pendingUsd: number;
  minWithdrawUsd: number;
  usdInrRate: number;
  withdrawals: Withdrawal[];
  ledger: LedgerEntry[];
};

function statusBadge(status: string) {
  const map: Record<string, string> = {
    PENDING:  "bg-muted text-muted-foreground",
    APPROVED: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    REJECTED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    PAID:     "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${map[status] ?? map.PENDING}`}>
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}

function ledgerLabel(type: string): string {
  const map: Record<string, string> = {
    EARNING_HELD:          "Earning (held)",
    HOLD_RELEASED:         "Hold released",
    WITHDRAWAL_REQUESTED:  "Withdrawal requested",
    WITHDRAWAL_REJECTED:   "Withdrawal refunded",
    WITHDRAWAL_PAID:       "Withdrawal paid",
    ADMIN_ADJUSTMENT:      "Admin adjustment",
  };
  return map[type] ?? type;
}

export function WalletClient({
  balanceUsd: initialBalance,
  pendingUsd,
  minWithdrawUsd,
  usdInrRate,
  withdrawals,
  ledger,
}: Props) {
  const [balance, setBalance] = useState(initialBalance);
  const [submitted, setSubmitted] = useState(false);

  function handleWithdrawalSuccess() {
    setSubmitted(true);
    // Optimistically update — real balance refreshes on next page load
    setBalance((b) => Math.max(0, b));
  }

  return (
    <div className="grid gap-6">
      {/* Balance cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardDescription>Available balance</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{formatUsd(balance)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Pending review</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{formatUsd(pendingUsd)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Released to your balance after the review hold period.
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="withdraw">
        <TabsList>
          <TabsTrigger value="withdraw">Withdraw</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="ledger">Ledger</TabsTrigger>
        </TabsList>

        <TabsContent value="withdraw" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Request UPI withdrawal</CardTitle>
              <CardDescription>
                Minimum {formatUsd(minWithdrawUsd)}. Payment is in INR at the rate set by the admin.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submitted ? (
                <div className="rounded-lg border bg-muted/40 p-4 text-sm">
                  Withdrawal request submitted. The admin will review and approve it.
                  Reload the page to request another.
                </div>
              ) : balance < minWithdrawUsd ? (
                <p className="text-sm text-muted-foreground">
                  Your balance ({formatUsd(balance)}) is below the minimum withdrawal
                  amount of {formatUsd(minWithdrawUsd)}.
                </p>
              ) : (
                <WithdrawalForm
                  balanceUsd={balance}
                  minWithdrawUsd={minWithdrawUsd}
                  usdInrRate={usdInrRate}
                  onSuccess={handleWithdrawalSuccess}
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Withdrawal history</CardTitle>
            </CardHeader>
            <CardContent>
              {withdrawals.length === 0 ? (
                <p className="text-sm text-muted-foreground">No withdrawals yet.</p>
              ) : (
                <div className="divide-y">
                  {withdrawals.map((w) => (
                    <div key={w.id} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <p className="font-medium tabular-nums">
                          {formatUsd(w.amountUsd)}
                          <span className="ml-2 text-muted-foreground font-normal">
                            → ₹{w.amountInr.toFixed(2)}
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground">{w.upiId}</p>
                      </div>
                      <div className="text-right">
                        {statusBadge(w.status)}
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
        </TabsContent>

        <TabsContent value="ledger" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Ledger</CardTitle>
              <CardDescription>Last 30 balance changes.</CardDescription>
            </CardHeader>
            <CardContent>
              {ledger.length === 0 ? (
                <p className="text-sm text-muted-foreground">No entries yet.</p>
              ) : (
                <div className="divide-y">
                  {ledger.map((e) => (
                    <div key={e.id} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <p className="font-medium">{ledgerLabel(e.type)}</p>
                        {e.note ? (
                          <p className="text-xs text-muted-foreground">{e.note}</p>
                        ) : null}
                      </div>
                      <div className="text-right">
                        <p className={`tabular-nums font-medium ${e.amountUsd >= 0 ? "text-green-600 dark:text-green-400" : "text-destructive"}`}>
                          {e.amountUsd >= 0 ? "+" : ""}{formatUsd(e.amountUsd)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(e.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
