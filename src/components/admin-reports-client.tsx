"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Report = {
  id: string;
  shortCode: string | null;
  destination: string | null;
  category: string;
  details: string;
  status: string;
  adminNote: string | null;
  reporterContact: string | null;
  createdAt: string;
};

const statusColors: Record<string, string> = {
  OPEN:       "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  REVIEWING:  "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  RESOLVED:   "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  DISMISSED:  "bg-muted text-muted-foreground",
};

export function AdminReportsClient({ reports: initial }: { reports: Report[] }) {
  const [reports, setReports] = useState(initial);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<string | null>(null);

  async function update(id: string, status: string) {
    setLoading(id);
    try {
      const res = await fetch(`/api/admin/reports/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status, adminNote: notes[id] ?? "" }),
      });
      const data = (await res.json()) as { ok: boolean };
      if (data.ok) {
        setReports((prev) =>
          prev.map((r) =>
            r.id === id ? { ...r, status, adminNote: notes[id] ?? r.adminNote } : r,
          ),
        );
      }
    } finally {
      setLoading(null);
    }
  }

  const open     = reports.filter((r) => r.status === "OPEN" || r.status === "REVIEWING");
  const resolved = reports.filter((r) => r.status === "RESOLVED" || r.status === "DISMISSED");

  function renderReport(r: Report) {
    return (
      <Card key={r.id}>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[r.status] ?? ""}`}
                >
                  {r.status.charAt(0) + r.status.slice(1).toLowerCase()}
                </span>
                <Badge variant="secondary">{r.category.replace("_", " ")}</Badge>
                {r.shortCode ? (
                  <span className="font-mono text-xs text-primary">/{r.shortCode}</span>
                ) : null}
              </div>
              <p className="mt-2 text-sm">{r.details}</p>
              {r.destination ? (
                <p className="mt-1 text-xs text-muted-foreground truncate">
                  {r.destination}
                </p>
              ) : null}
              {r.reporterContact ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  Contact: {r.reporterContact}
                </p>
              ) : null}
              {r.adminNote ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  Note: {r.adminNote}
                </p>
              ) : null}
              <p className="mt-1 text-xs text-muted-foreground">
                {new Date(r.createdAt).toLocaleString()}
              </p>
            </div>

            <div className="flex flex-col gap-2 min-w-[180px]">
              <Input
                placeholder="Admin note (optional)"
                value={notes[r.id] ?? ""}
                onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))}
                className="h-7 text-xs"
              />
              <div className="flex gap-1 flex-wrap">
                {["OPEN", "REVIEWING"].includes(r.status) ? (
                  <>
                    <Button size="sm" variant="outline" disabled={!!loading}
                      onClick={() => update(r.id, "REVIEWING")}>
                      Reviewing
                    </Button>
                    <Button size="sm" variant="default" disabled={!!loading}
                      onClick={() => update(r.id, "RESOLVED")}>
                      Resolve
                    </Button>
                    <Button size="sm" variant="secondary" disabled={!!loading}
                      onClick={() => update(r.id, "DISMISSED")}>
                      Dismiss
                    </Button>
                  </>
                ) : (
                  <Button size="sm" variant="outline" disabled={!!loading}
                    onClick={() => update(r.id, "OPEN")}>
                    Reopen
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-3">
        <h2 className="text-sm font-medium">Open ({open.length})</h2>
        {open.length === 0 ? (
          <p className="text-sm text-muted-foreground">No open reports.</p>
        ) : open.map(renderReport)}
      </div>
      {resolved.length > 0 ? (
        <div className="grid gap-3">
          <h2 className="text-sm font-medium">Resolved / Dismissed</h2>
          {resolved.map(renderReport)}
        </div>
      ) : null}
    </div>
  );
}
