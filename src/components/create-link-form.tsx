"use client";

import { useState } from "react";
import { Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Link = {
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
  appUrl: string;
  onCreated: (link: Link) => void;
};

export function CreateLinkForm({ appUrl, onCreated }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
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
      const data = (await res.json()) as { ok: boolean; message?: string; link?: Link };
      if (!data.ok) { setError(data.message ?? "Could not create link."); return; }
      onCreated(data.link!);
      setOpen(false);
      (e.target as HTMLFormElement).reset();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)}>
        <Link2 className="size-4" />
        Create a short link
      </Button>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>New short link</CardTitle>
        <CardDescription>
          Your link will be live at <span className="font-medium">{appUrl}/</span>
          <span className="text-primary">code</span>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="destination">Destination URL</Label>
            <Input
              id="destination"
              name="destination"
              required
              placeholder="https://example.com/your-page"
              autoFocus
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="title">
              Title <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="title"
              name="title"
              placeholder="My link"
              maxLength={120}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="alias">
              Custom alias <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="alias"
              name="alias"
              placeholder="my-alias"
              maxLength={32}
              pattern="[a-zA-Z0-9_\-]*"
            />
            <p className="text-xs text-muted-foreground">
              3–32 characters, letters, numbers, hyphens, underscores.
              Leave blank for a random code.
            </p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="plan">Plan</Label>
            <Select name="plan" defaultValue="STANDARD">
              <SelectTrigger id="plan">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="STANDARD">Standard — 1 ad page</SelectItem>
                <SelectItem value="PRO">Pro — 2 ad pages</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}

          <div className="flex gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Creating" : "Create link"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => { setOpen(false); setError(""); }}
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
