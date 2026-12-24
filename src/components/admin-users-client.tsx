"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatUsd } from "@/lib/money";

type User = {
  id: string;
  telegramId: string;
  username: string | null;
  firstName: string | null;
  role: string;
  banned: boolean;
  banReason: string | null;
  balanceUsd: number;
  lifetimeUsd: number;
  createdAt: string;
};

export function AdminUsersClient({ users: initial }: { users: User[] }) {
  const [users, setUsers] = useState(initial);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});

  async function update(id: string, payload: object) {
    setLoading(id);
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok: boolean };
      if (data.ok) {
        setUsers((prev) => prev.map((u) => u.id === id ? { ...u, ...payload } : u));
      }
    } finally {
      setLoading(null);
    }
  }

  const filtered = users.filter((u) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      u.telegramId.includes(q) ||
      u.username?.toLowerCase().includes(q) ||
      u.firstName?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="grid gap-4">
      <Input
        placeholder="Search by name, username or Telegram id"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />

      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">No users found.</p>
      ) : (
        filtered.map((u) => (
          <Card key={u.id}>
            <CardContent className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium">
                      {u.firstName ?? u.username ?? u.telegramId}
                    </span>
                    {u.username ? (
                      <span className="text-xs text-muted-foreground">@{u.username}</span>
                    ) : null}
                    <Badge variant={u.role === "ADMIN" ? "default" : "secondary"}>
                      {u.role.charAt(0) + u.role.slice(1).toLowerCase()}
                    </Badge>
                    {u.banned ? (
                      <Badge variant="destructive">Banned</Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    ID: {u.telegramId} · Balance: {formatUsd(u.balanceUsd)} · Lifetime: {formatUsd(u.lifetimeUsd)}
                  </p>
                  {u.banReason ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">Reason: {u.banReason}</p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-2 min-w-[200px]">
                  <Input
                    placeholder="Ban reason (optional)"
                    value={reasons[u.id] ?? ""}
                    onChange={(e) => setReasons((r) => ({ ...r, [u.id]: e.target.value }))}
                    className="h-7 text-xs"
                  />
                  <div className="flex gap-1 flex-wrap">
                    {u.banned ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={loading === u.id}
                        onClick={() => update(u.id, { banned: false, banReason: null })}
                      >
                        Unban
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={loading === u.id}
                        onClick={() => update(u.id, { banned: true, banReason: reasons[u.id] ?? null })}
                      >
                        Ban
                      </Button>
                    )}
                    {u.role !== "ADMIN" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={loading === u.id}
                        onClick={() => update(u.id, { role: "ADMIN" })}
                      >
                        Make admin
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={loading === u.id}
                        onClick={() => update(u.id, { role: "USER" })}
                      >
                        Remove admin
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
