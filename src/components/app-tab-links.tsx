"use client";

import { useState } from "react";
import { Copy, CheckCheck, ExternalLink, EyeOff, Eye, Trash2, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { formatCount, formatUsd } from "@/lib/money";
import type { LinkRow, AppSettings } from "@/components/app-shell";

type Props = {
  links: LinkRow[];
  appUrl: string;
  settings: AppSettings;
  onLinksChange: (links: LinkRow[]) => void;
};

export function AppTabLinks({ links, appUrl, settings, onLinksChange }: Props) {
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  function shortUrl(code: string) { return `${appUrl}/${code}`; }

  async function copyLink(code: string) {
    await navigator.clipboard.writeText(shortUrl(code));
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  }

  async function toggle(code: string, disabled: boolean) {
    const res = await fetch(`/api/links/${code}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ disabled }),
    });
    const data = (await res.json()) as { ok: boolean };
    if (data.ok) {
      onLinksChange(links.map((l) => l.code === code ? { ...l, disabled } : l));
    }
  }

  async function deleteLink(code: string) {
    setDeleting(true);
    const res = await fetch(`/api/links/${code}`, { method: "DELETE" });
    const data = (await res.json()) as { ok: boolean };
    if (data.ok) onLinksChange(links.filter((l) => l.code !== code));
    setDeleting(false);
    setConfirmDelete(null);
  }

  async function onCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          destination: form.get("destination"),
          alias: form.get("alias"),
          plan: form.get("plan"),
          title: form.get("title"),
        }),
      });
      const data = (await res.json()) as { ok: boolean; message?: string; link?: LinkRow };
      if (!data.ok) { setError(data.message ?? "Failed."); return; }
      onLinksChange([data.link!, ...links]);
      setCreating(false);
    } catch { setError("Network error."); }
    finally { setLoading(false); }
  }

  return (
    <div className="p-4 grid gap-4">
      {/* Create button */}
      <Button onClick={() => setCreating(true)} className="w-full">
        <Plus className="size-4" /> Create short link
      </Button>

      {/* Create form */}
      {creating ? (
        <div className="rounded-xl border bg-card p-4 grid gap-3">
          <div className="flex items-center justify-between">
            <p className="font-medium text-sm">New link</p>
            <button onClick={() => setCreating(false)}>
              <X className="size-4 text-muted-foreground" />
            </button>
          </div>
          <form onSubmit={onCreate} className="grid gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="destination" className="text-xs">Destination URL</Label>
              <Input id="destination" name="destination" required placeholder="https://example.com" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="title" className="text-xs">Title (optional)</Label>
              <Input id="title" name="title" placeholder="My link" maxLength={120} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="alias" className="text-xs">Custom alias (optional)</Label>
              <Input id="alias" name="alias" placeholder="my-alias" maxLength={32} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="plan" className="text-xs">Plan</Label>
              <Select name="plan" defaultValue="STANDARD">
                <SelectTrigger id="plan">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="STANDARD">
                    Standard — 1 ad · {formatUsd(settings.cpmStandardEstimateUsd)} CPM est.
                  </SelectItem>
                  <SelectItem value="PRO">
                    Pro — 2 ads · {formatUsd(settings.cpmProEstimateUsd)} CPM est.
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            {error ? <p className="text-xs text-destructive">{error}</p> : null}
            <Button type="submit" disabled={loading}>
              {loading ? "Creating" : "Create"}
            </Button>
          </form>
        </div>
      ) : null}

      {/* Links list */}
      {links.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">No links yet. Create your first one above.</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {links.map((link) => (
            <div
              key={link.id}
              className={`rounded-xl border bg-card p-4 ${link.disabled ? "opacity-60" : ""}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm font-medium text-primary">/{link.code}</span>
                    <Badge variant={link.plan === "PRO" ? "default" : "secondary"} className="text-xs">
                      {link.plan === "PRO" ? "Pro" : "Standard"}
                    </Badge>
                    {link.disabled ? <Badge variant="secondary" className="text-xs">Off</Badge> : null}
                  </div>
                  {link.title ? (
                    <p className="mt-0.5 text-xs text-muted-foreground truncate">{link.title}</p>
                  ) : null}
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatCount(link.viewsValid)} counted · {formatCount(link.viewsTotal)} total
                  </p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => copyLink(link.code)}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                    aria-label="Copy"
                  >
                    {copied === link.code ? <CheckCheck className="size-4 text-primary" /> : <Copy className="size-4" />}
                  </button>
                  <a
                    href={link.destination}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <ExternalLink className="size-4" />
                  </a>
                  <button
                    onClick={() => toggle(link.code, !link.disabled)}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                    aria-label={link.disabled ? "Enable" : "Disable"}
                  >
                    {link.disabled ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                  </button>
                  <button
                    onClick={() => setConfirmDelete(link.code)}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                    aria-label="Delete"
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={confirmDelete !== null} onOpenChange={(o) => { if (!o) setConfirmDelete(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete /{confirmDelete}?</DialogTitle>
            <DialogDescription>This cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>Cancel</Button>
            <Button variant="destructive" disabled={deleting}
              onClick={() => confirmDelete && deleteLink(confirmDelete)}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
