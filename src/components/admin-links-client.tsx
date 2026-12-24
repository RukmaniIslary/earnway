"use client";

import { useState } from "react";
import { EyeOff, Eye, Trash2, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCount } from "@/lib/money";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

type Link = {
  id: string;
  code: string;
  destination: string;
  title: string | null;
  plan: string;
  disabled: boolean;
  viewsTotal: number;
  viewsValid: number;
  ownerName: string;
  createdAt: string;
};

export function AdminLinksClient({ links: initial }: { links: Link[] }) {
  const [links, setLinks]         = useState(initial);
  const [search, setSearch]       = useState("");
  const [loading, setLoading]     = useState<string | null>(null);
  const [confirmCode, setConfirm] = useState<string | null>(null);

  async function toggle(code: string, disabled: boolean) {
    setLoading(code);
    try {
      const res = await fetch(`/api/admin/links/${code}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ disabled }),
      });
      const data = (await res.json()) as { ok: boolean };
      if (data.ok) setLinks((prev) => prev.map((l) => l.code === code ? { ...l, disabled } : l));
    } finally { setLoading(null); }
  }

  async function deleteLink(code: string) {
    setLoading(code);
    try {
      const res = await fetch(`/api/admin/links/${code}`, { method: "DELETE" });
      const data = (await res.json()) as { ok: boolean };
      if (data.ok) setLinks((prev) => prev.filter((l) => l.code !== code));
    } finally { setLoading(null); setConfirm(null); }
  }

  const filtered = links.filter((l) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return l.code.includes(q) || l.destination.toLowerCase().includes(q) || l.ownerName.toLowerCase().includes(q);
  });

  return (
    <>
      <Input
        placeholder="Search by code, destination or owner"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />

      <div className="rounded-lg border mt-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead className="hidden md:table-cell">Destination</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead className="text-right">Views</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground text-sm">
                  No links found.
                </TableCell>
              </TableRow>
            ) : filtered.map((l) => (
              <TableRow key={l.id} className={l.disabled ? "opacity-50" : ""}>
                <TableCell className="font-mono text-sm text-primary">
                  /{l.code}
                  {l.disabled ? <Badge variant="secondary" className="ml-2 text-xs">Off</Badge> : null}
                </TableCell>
                <TableCell className="hidden md:table-cell max-w-[200px]">
                  <span className="truncate block text-xs text-muted-foreground">{l.destination}</span>
                </TableCell>
                <TableCell className="text-sm">{l.ownerName}</TableCell>
                <TableCell>
                  <Badge variant={l.plan === "PRO" ? "default" : "secondary"}>
                    {l.plan === "PRO" ? "Pro" : "Std"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums text-sm">
                  {formatCount(l.viewsValid)}/{formatCount(l.viewsTotal)}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon"
                      render={<a href={l.destination} target="_blank" rel="noopener noreferrer" />}
                      aria-label="Open destination">
                      <ExternalLink className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon"
                      disabled={!!loading}
                      aria-label={l.disabled ? "Enable" : "Disable"}
                      onClick={() => toggle(l.code, !l.disabled)}>
                      {l.disabled ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                    </Button>
                    <Button variant="ghost" size="icon"
                      aria-label="Delete"
                      onClick={() => setConfirm(l.code)}>
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={confirmCode !== null} onOpenChange={(o) => { if (!o) setConfirm(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete /{confirmCode}?</DialogTitle>
            <DialogDescription>
              This deletes the link and all its view records permanently.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>Cancel</Button>
            <Button variant="destructive" disabled={!!loading}
              onClick={() => confirmCode && deleteLink(confirmCode)}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
