"use client";

import { useState } from "react";
import {
  Copy,
  ExternalLink,
  EyeOff,
  Eye,
  Trash2,
  CheckCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCount } from "@/lib/money";

export type LinkRow = {
  id: string;
  code: string;
  destination: string;
  title: string | null;
  plan: string;
  disabled: boolean;
  viewsTotal: number;
  viewsValid: number;
  createdAt: string;
};

type Props = {
  links: LinkRow[];
  appUrl: string;
};

export function LinksTable({ links: initial, appUrl }: Props) {
  const [links, setLinks] = useState(initial);
  const [copied, setCopied] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirmCode, setConfirmCode] = useState<string | null>(null);

  function shortUrl(code: string) {
    return `${appUrl}/${code}`;
  }

  async function copyLink(code: string) {
    await navigator.clipboard.writeText(shortUrl(code));
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  }

  async function toggleDisabled(code: string, current: boolean) {
    const res = await fetch(`/api/links/${code}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ disabled: !current }),
    });
    const data = (await res.json()) as { ok: boolean; link?: LinkRow };
    if (data.ok && data.link) {
      setLinks((prev) =>
        prev.map((l) => (l.code === code ? { ...l, disabled: !current } : l)),
      );
    }
  }

  async function deleteLink(code: string) {
    setDeleting(code);
    try {
      const res = await fetch(`/api/links/${code}`, { method: "DELETE" });
      const data = (await res.json()) as { ok: boolean };
      if (data.ok) {
        setLinks((prev) => prev.filter((l) => l.code !== code));
      }
    } finally {
      setDeleting(null);
      setConfirmCode(null);
    }
  }

  if (links.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        No links yet. Create your first one above.
      </p>
    );
  }

  return (
    <>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Short link</TableHead>
              <TableHead className="hidden sm:table-cell">Destination</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead className="text-right">Views</TableHead>
              <TableHead className="text-right">Counted</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {links.map((link) => (
              <TableRow key={link.id} className={link.disabled ? "opacity-50" : ""}>
                <TableCell>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-mono text-sm text-primary">
                      /{link.code}
                    </span>
                    {link.title ? (
                      <span className="text-xs text-muted-foreground truncate max-w-[140px]">
                        {link.title}
                      </span>
                    ) : null}
                    {link.disabled ? (
                      <Badge variant="secondary" className="w-fit text-xs">
                        Disabled
                      </Badge>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="hidden sm:table-cell max-w-[200px]">
                  <span className="truncate block text-xs text-muted-foreground">
                    {link.destination}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant={link.plan === "PRO" ? "default" : "secondary"}>
                    {link.plan === "PRO" ? "Pro" : "Standard"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums text-sm">
                  {formatCount(link.viewsTotal)}
                </TableCell>
                <TableCell className="text-right tabular-nums text-sm">
                  {formatCount(link.viewsValid)}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Copy short link"
                      onClick={() => copyLink(link.code)}
                    >
                      {copied === link.code ? (
                        <CheckCheck className="size-4 text-primary" />
                      ) : (
                        <Copy className="size-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Open destination"
                      render={
                        <a
                          href={link.destination}
                          target="_blank"
                          rel="noopener noreferrer"
                        />
                      }
                    >
                      <ExternalLink className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={link.disabled ? "Enable link" : "Disable link"}
                      onClick={() => toggleDisabled(link.code, link.disabled)}
                    >
                      {link.disabled ? (
                        <Eye className="size-4" />
                      ) : (
                        <EyeOff className="size-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete link"
                      onClick={() => setConfirmCode(link.code)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Delete confirmation dialog */}
      <Dialog
        open={confirmCode !== null}
        onOpenChange={(o) => { if (!o) setConfirmCode(null); }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this link?</DialogTitle>
            <DialogDescription>
              The short link <span className="font-mono font-medium">/{confirmCode}</span> and
              all its view records will be permanently deleted. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmCode(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleting === confirmCode}
              onClick={() => confirmCode && deleteLink(confirmCode)}
            >
              {deleting === confirmCode ? "Deleting" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
