"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatUsd, formatInr } from "@/lib/money";
import type { WithdrawalRow, LedgerRow, AppSettings } from "@/components/app-shell";

const statusColors: Record<string, string> = {
  PENDING:  "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  APPROVED: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  REJECTED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  PAID:     "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
};

function ledgerLabel(type: string): string {
  const map: Record<string, string> = {
    EARNING_HELD: "Earning (held)", HOLD_RELEASED: "Hold released",
    WITHDRAWAL_REQUESTED: "Withdrawal", WITHDRAWAL_REJECTED: "Refunded",
    WITHDRAWAL_PAID: "Paid", ADMIN_ADJUSTMENT: "Adjustment",
  };
  return map[type] ?? type;
}

type Props = {
  balanceUsd: number;
  pendingUsd: number;
  withdrawals: WithdrawalRow[];
  ledger: LedgerRow[];
  settings: AppSettings;
  onWithdraw: (amount: number) => void;
};

type View = "request" | "history" | "ledger";

export function AppTabWithdraw({
  balanceUsd: initialBalance,
  pendingUsd,
  withdrawals,
  ledger,
  settings,
  onWithdraw,
}: Props) {
  const [balance, setBalance] = useState(initialBalance);
  const [view, setView] = useState<View>("request");
  const [amount, setAmount] = useState("");
  const [upiId, setUpiId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const amountNum  = parseFloat(amount) || 0;
  const inrPreview = amountNum > 0 ? Math.round(amountNum * settings.usdInrRate * 100) / 100 : null;
  const canSubmit  = amountNum >= settings.minWithdrawUsd && amountNum <= balance && upiId.length >= 5;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ amountUsd: amountNum, upiId }),
      });
      const data = (await res.json()) as { ok: boolean; message?: string };
      if (!data.ok) { setError(data.message ?? "Failed."); return; }
      setBalance((b) => Math.max(0, b - amountNum));
      onWithdraw(amountNum);
      setSubmitted(true);
      setAmount("");
    } catch { setError("Network error."); }
    finally { setLoading(false); }
  }

  return (
    <div className="p-4 grid gap-4">
      {/* Balance cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Available</p>
          <p className="text-2xl font-semibold tabular-nums mt-1">{formatUsd(balance)}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Pending</p>
          <p className="text-2xl font-semibold tabular-nums mt-1">{formatUsd(pendingUsd)}</p>
        </div>
      </div>

      <p className="text-xs text-muted-foreground -mt-1">
        Dollar rate: $1 = ₹{settings.usdInrRate} · Minimum withdrawal: {formatUsd(settings.minWithdrawUsd)}
      </p>

      {/* Sub-tabs */}
      <div className="flex rounded-lg border overflow-hidden">
        {(["request", "history", "ledger"] as View[]).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`flex-1 py-2 text-xs font-medium transition-colors ${
              view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"
            }`}
          >
            {v === "request" ? "Withdraw" : v.charAt(0).toUpperCase() + v.slice(1)}
          </button>
        ))}
      </div>

      {/* Request form */}
      {view === "request" ? (
        submitted ? (
          <div className="rounded-xl border bg-muted/40 p-4 text-sm text-center">
            <p className="font-medium">Withdrawal submitted</p>
            <p className="mt-1 text-muted-foreground text-xs">The admin will review and process it.</p>
            <button className="mt-3 text-xs text-primary underline" onClick={() => setSubmitted(false)}>
              Make another request
            </button>
          </div>
        ) : balance < settings.minWithdrawUsd ? (
          <div className="rounded-xl border bg-muted/40 p-4 text-sm text-center text-muted-foreground">
            Your balance ({formatUsd(balance)}) is below the minimum of {formatUsd(settings.minWithdrawUsd)}.
          </div>
        ) : (
          <form onSubmit={submit} className="grid gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="amount" className="text-xs">Amount (USD)</Label>
              <Input
                id="amount" type="number" step="0.01"
                min={settings.minWithdrawUsd} max={balance}
                value={amount} onChange={(e) => setAmount(e.target.value)}
                placeholder={`Min ${formatUsd(settings.minWithdrawUsd)}`}
                required
              />
              {inrPreview ? (
                <p className="text-xs text-muted-foreground">
                  You receive approx. {formatInr(inrPreview)}
                </p>
              ) : null}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="upiId" className="text-xs">UPI id</Label>
              <Input
                id="upiId" value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="yourname@bank" required
              />
            </div>
            {error ? <p className="text-xs text-destructive">{error}</p> : null}
            <Button type="submit" disabled={!canSubmit || loading}>
              {loading ? "Submitting" : "Request withdrawal"}
            </Button>
          </form>
        )
      ) : null}

      {/* History */}
      {view === "history" ? (
        withdrawals.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-8">No withdrawals yet.</p>
        ) : (
          <div className="rounded-xl border bg-card divide-y">
            {withdrawals.map((w) => (
              <div key={w.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium tabular-nums text-sm">{formatUsd(w.amountUsd)}</p>
                  <p className="text-xs text-muted-foreground">{w.upiId}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(w.requestedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[w.status] ?? ""}`}>
                    {w.status.charAt(0) + w.status.slice(1).toLowerCase()}
                  </span>
                  <p className="mt-1 text-xs text-muted-foreground">₹{w.amountInr.toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        )
      ) : null}

      {/* Ledger */}
      {view === "ledger" ? (
        ledger.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-8">No entries yet.</p>
        ) : (
          <div className="rounded-xl border bg-card divide-y">
            {ledger.map((e) => (
              <div key={e.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm font-medium">{ledgerLabel(e.type)}</p>
                  {e.note ? <p className="text-xs text-muted-foreground">{e.note}</p> : null}
                  <p className="text-xs text-muted-foreground">
                    {new Date(e.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <p className={`tabular-nums font-medium text-sm ${e.amountUsd >= 0 ? "text-green-600 dark:text-green-400" : "text-destructive"}`}>
                  {e.amountUsd >= 0 ? "+" : ""}{formatUsd(e.amountUsd)}
                </p>
              </div>
            ))}
          </div>
        )
      ) : null}
    </div>
  );
}
