"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatUsd } from "@/lib/money";

type Withdrawal = {
  id: string;
  userId: string;
  userName: string;
  amountUsd: number;
  amountInr: number;
  rateUsdInr: number;
  upiId: string;
  status: string;
  adminNote: string | null;
  requestedAt: string;
};

const statusColors: Record<string, string> = {
  PENDING:  "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  APPROVED: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  REJECTED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  PAID:     "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
};

export function AdminWithdrawalsClient({ withdrawals: initial }: { withdrawals: Withdrawal[] }) {
  const [items, setItems] = useState(initial);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<string | null>(null);

  async function action(id: string, act: "approve" | "reject" | "paid") {
    setLoading(id + act);
    try {
      const res = await fetch(`/api/admin/withdrawals/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: act, note: notes[id] ?? "" }),
      });
      const data = (await res.json()) as { ok: boolean; status?: string };
      if (data.ok && data.status) {
        setItems((prev) =>
          prev.map((w) =>
            w.id === id ? { ...w, status: data.status!, adminNote: notes[id] ?? w.adminNote } : w,
          ),
        );
      }
    } finally {
      setLoading(null);
    }
  }

  const pending = items.filter((w) => w.status === "PENDING");
  const others  = items.filter((w) => w.status !== "PENDING");

  function renderTable(rows: Withdrawal[], showActions: boolean) {
    if (rows.length === 0) return (
      <p className="text-sm text-muted-foreground p-4">None.</p>
    );
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>User</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>UPI</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Status</TableHead>
            {showActions ? <TableHead>Actions</TableHead> : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((w) => (
            <TableRow key={w.id}>
              <TableCell className="text-sm">{w.userName}</TableCell>
              <TableCell className="tabular-nums text-sm">
                {formatUsd(w.amountUsd)}
                <span className="block text-xs text-muted-foreground">
                  ₹{w.amountInr.toFixed(2)} @ {w.rateUsdInr}
                </span>
              </TableCell>
              <TableCell className="text-sm font-mono">{w.upiId}</TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {new Date(w.requestedAt).toLocaleDateString()}
              </TableCell>
              <TableCell>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[w.status] ?? ""}`}>
                  {w.status.charAt(0) + w.status.slice(1).toLowerCase()}
                </span>
                {w.adminNote ? (
                  <p className="mt-0.5 text-xs text-muted-foreground">{w.adminNote}</p>
                ) : null}
              </TableCell>
              {showActions ? (
                <TableCell>
                  <div className="flex flex-col gap-2">
                    <Input
                      placeholder="Note (optional)"
                      value={notes[w.id] ?? ""}
                      onChange={(e) => setNotes((n) => ({ ...n, [w.id]: e.target.value }))}
                      className="h-7 text-xs"
                    />
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!!loading}
                        onClick={() => action(w.id, "approve")}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!!loading}
                        onClick={() => action(w.id, "paid")}
                      >
                        Paid
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={!!loading}
                        onClick={() => action(w.id, "reject")}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                </TableCell>
              ) : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Pending ({pending.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {renderTable(pending, true)}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Processed</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {renderTable(others, false)}
        </CardContent>
      </Card>
    </div>
  );
}
