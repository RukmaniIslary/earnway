"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatUsd } from "@/lib/money";

type Row = {
  id: string;
  day: string;
  revenueUsd: number;
  distributed: boolean;
  createdAt: string;
};

export function AdminRevenueClient({ rows: initial }: { rows: Row[] }) {
  const [rows, setRows] = useState(initial);
  const [day, setDay] = useState(new Date().toISOString().slice(0, 10));
  const [revenue, setRevenue] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch("/api/admin/revenue", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ day, revenueUsd: parseFloat(revenue) }),
      });
      const data = (await res.json()) as { ok: boolean; message?: string; distributed?: number };
      if (!data.ok) { setError(data.message ?? "Failed."); return; }
      setMessage(`Distributed to ${data.distributed} publishers.`);
      setRows((prev) => [
        { id: day, day, revenueUsd: parseFloat(revenue), distributed: true, createdAt: new Date().toISOString() },
        ...prev.filter((r) => r.day !== day),
      ]);
      setRevenue("");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function triggerRelease() {
    setLoading(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch("/api/admin/release", { method: "POST" });
      const data = (await res.json()) as { ok: boolean; released?: number };
      setMessage(data.ok ? `Released held earnings for ${data.released} users.` : "Failed.");
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Enter daily revenue</CardTitle>
          <CardDescription>
            Enter the total Monetag revenue for the day. Earnings are distributed
            immediately as held amounts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-4 max-w-sm">
            <div className="grid gap-2">
              <Label htmlFor="day">Day</Label>
              <Input
                id="day"
                type="date"
                value={day}
                onChange={(e) => setDay(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="revenue">Revenue (USD)</Label>
              <Input
                id="revenue"
                type="number"
                min="0.01"
                step="0.01"
                value={revenue}
                onChange={(e) => setRevenue(e.target.value)}
                placeholder="e.g. 12.50"
                required
              />
            </div>
            {message ? <p className="text-sm text-primary">{message}</p> : null}
            {error   ? <p className="text-sm text-destructive">{error}</p> : null}
            <Button type="submit" disabled={loading}>
              {loading ? "Distributing" : "Enter and distribute"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Release held earnings</CardTitle>
          <CardDescription>
            Move earnings older than the hold window into withdrawable balances.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={triggerRelease} disabled={loading}>
            Release now
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent entries</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No entries yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Day</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-sm">{r.day}</TableCell>
                    <TableCell className="tabular-nums">{formatUsd(r.revenueUsd)}</TableCell>
                    <TableCell>
                      <Badge variant={r.distributed ? "default" : "secondary"}>
                        {r.distributed ? "Distributed" : "Pending"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
