"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatInr, formatUsd, toNumber } from "@/lib/money";

type Props = {
  balanceUsd: number;
  minWithdrawUsd: number;
  usdInrRate: number;
  onSuccess: () => void;
};

export function WithdrawalForm({ balanceUsd, minWithdrawUsd, usdInrRate, onSuccess }: Props) {
  const [amount, setAmount] = useState("");
  const [upiId, setUpiId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const amountNum = toNumber(amount);
  const inrPreview = amountNum > 0 ? usdToInrPreview(amountNum, usdInrRate) : null;
  const canSubmit = amountNum >= minWithdrawUsd && amountNum <= balanceUsd && upiId.length >= 5;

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
      if (!data.ok) { setError(data.message ?? "Could not submit withdrawal."); return; }
      onSuccess();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="amount">Amount (USD)</Label>
        <Input
          id="amount"
          type="number"
          min={minWithdrawUsd}
          max={balanceUsd}
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={`Min ${formatUsd(minWithdrawUsd)}`}
          required
        />
        {inrPreview ? (
          <p className="text-xs text-muted-foreground">
            You will receive approximately {formatInr(inrPreview)} at the current rate
            of ₹{usdInrRate}/USD.
          </p>
        ) : null}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="upiId">UPI id</Label>
        <Input
          id="upiId"
          value={upiId}
          onChange={(e) => setUpiId(e.target.value)}
          placeholder="yourname@bank"
          required
        />
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <Button type="submit" disabled={!canSubmit || loading}>
        {loading ? "Submitting" : "Request withdrawal"}
      </Button>

      <p className="text-xs text-muted-foreground">
        Withdrawals are reviewed before payment. The INR amount is fixed at the
        rate shown at the time of approval.
      </p>
    </form>
  );
}

function usdToInrPreview(usd: number, rate: number): number {
  return Math.round(usd * rate * 100) / 100;
}
