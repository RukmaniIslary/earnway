"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

type Settings = {
  cpmStandardEstimateUsd: number;
  cpmProEstimateUsd: number;
  revenueShareStandard: number;
  revenueSharePro: number;
  usdInrRate: number;
  minWithdrawUsd: number;
  holdDays: number;
  perVisitorDailyViews: number;
  perIpDailyViews: number;
  userDailyViewLimit: number;
  countdownSeconds: number;
};

export function AdminSettingsClient({ initial }: { initial: Settings }) {
  const [form, setForm] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function set(key: keyof Settings, value: string) {
    setForm((f) => ({ ...f, [key]: Number(value) }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { ok: boolean; message?: string };
      if (!data.ok) { setError(data.message ?? "Failed."); return; }
      setMessage("Settings saved.");
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  function field(label: string, key: keyof Settings, hint?: string, step = "0.01") {
    return (
      <div className="grid gap-1.5">
        <Label htmlFor={key}>{label}</Label>
        <Input
          id={key}
          type="number"
          step={step}
          value={form[key]}
          onChange={(e) => set(key, e.target.value)}
        />
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
    );
  }

  return (
    <form onSubmit={save}>
      <div className="grid gap-6 max-w-xl">
        <Card>
          <CardHeader>
            <CardTitle>Rates</CardTitle>
            <CardDescription>
              CPM figures shown to users are estimates only. Revenue shares determine how
              recorded ad revenue is split.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {field("Standard CPM estimate (USD)", "cpmStandardEstimateUsd")}
            {field("Pro CPM estimate (USD)", "cpmProEstimateUsd")}
            {field("Standard revenue share (0–1)", "revenueShareStandard", "e.g. 0.7 = 70%")}
            {field("Pro revenue share (0–1)", "revenueSharePro", "e.g. 0.75 = 75%")}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payouts</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            {field("USD to INR rate", "usdInrRate", "Applied at time of withdrawal approval")}
            {field("Minimum withdrawal (USD)", "minWithdrawUsd")}
            {field("Hold period (days)", "holdDays", "New earnings held before becoming withdrawable", "1")}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Fraud limits</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            {field("Per-visitor daily views (per link)", "perVisitorDailyViews", "", "1")}
            {field("Per-IP daily views (all links)", "perIpDailyViews", "", "1")}
            {field("Per-user daily counted view cap", "userDailyViewLimit", "Max counted views across all of a publisher's links per day", "1")}
            {field("Countdown seconds", "countdownSeconds", "Min 3, max 60", "1")}
          </CardContent>
        </Card>

        <Separator />

        {message ? <p className="text-sm text-primary">{message}</p> : null}
        {error   ? <p className="text-sm text-destructive">{error}</p>   : null}

        <Button type="submit" disabled={loading}>
          {loading ? "Saving" : "Save settings"}
        </Button>
      </div>
    </form>
  );
}
