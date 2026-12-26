"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { formatUsd } from "@/lib/money";
import type { AppUser } from "@/components/app-shell";

const TRAFFIC_SOURCES = [
  { value: "telegram_channel", label: "Telegram Channel" },
  { value: "telegram_group",   label: "Telegram Group" },
  { value: "youtube",          label: "YouTube Channel" },
  { value: "whatsapp",         label: "WhatsApp Channel" },
  { value: "instagram",        label: "Instagram Page" },
  { value: "facebook",         label: "Facebook Page" },
  { value: "other",            label: "Other" },
] as const;

export function AppTabProfile({ user }: { user: AppUser }) {
  const [upiId,         setUpiId]         = useState(user.savedUpiId   ?? "");
  const [trafficSource, setTrafficSource] = useState(user.trafficSource ?? "");
  const [platformLink,  setPlatformLink]  = useState(user.platformLink  ?? "");
  const [contactInfo,   setContactInfo]   = useState(user.contactInfo   ?? "");
  const [loading,       setLoading]       = useState(false);
  const [message,       setMessage]       = useState("");
  const [error,         setError]         = useState("");

  const displayName = user.firstName
    ? user.firstName + (user.lastName ? ` ${user.lastName}` : "")
    : user.username ? `@${user.username}` : user.telegramId;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ upiId, trafficSource, platformLink, contactInfo }),
      });
      const data = (await res.json()) as { ok: boolean; message?: string };
      if (!data.ok) { setError(data.message ?? "Failed."); return; }
      setMessage("Profile saved.");
    } catch { setError("Network error."); }
    finally { setLoading(false); }
  }

  return (
    <div className="p-4 grid gap-4">
      {/* Avatar card */}
      <div className="rounded-xl border bg-card p-4 flex items-center gap-4">
        {user.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.photoUrl} alt="" className="size-14 rounded-full" referrerPolicy="no-referrer" />
        ) : (
          <span className="flex size-14 items-center justify-center rounded-full bg-primary text-xl font-semibold text-primary-foreground">
            {displayName.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div>
          <p className="font-semibold">{displayName}</p>
          {user.username ? <p className="text-xs text-muted-foreground">@{user.username}</p> : null}
          <p className="mt-1 text-xs text-muted-foreground">
            Lifetime earnings: <span className="font-medium text-foreground">{formatUsd(user.lifetimeUsd)}</span>
          </p>
        </div>
      </div>

      <form onSubmit={save} className="grid gap-4">
        {/* Withdrawal details */}
        <div className="rounded-xl border bg-card p-4 grid gap-3">
          <p className="text-sm font-medium">Withdrawal details</p>
          <div className="grid gap-1.5">
            <Label htmlFor="upiId" className="text-xs">UPI id</Label>
            <Input
              id="upiId"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="yourname@bank"
            />
            <p className="text-xs text-muted-foreground">
              Saved here so you do not need to type it every time.
            </p>
          </div>
        </div>

        {/* Traffic source */}
        <div className="rounded-xl border bg-card p-4 grid gap-3">
          <p className="text-sm font-medium">Traffic source</p>
          <div className="grid gap-1.5">
            <Label htmlFor="trafficSource" className="text-xs">Where do you share links?</Label>
            <Select value={trafficSource} onValueChange={(v) => setTrafficSource(v ?? "")}>
              <SelectTrigger id="trafficSource">
                <SelectValue placeholder="Select platform" />
              </SelectTrigger>
              <SelectContent>
                {TRAFFIC_SOURCES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="platformLink" className="text-xs">Platform link</Label>
            <Input
              id="platformLink"
              value={platformLink}
              onChange={(e) => setPlatformLink(e.target.value)}
              placeholder="https://t.me/yourchannel"
            />
          </div>
        </div>

        {/* Contact */}
        <div className="rounded-xl border bg-card p-4 grid gap-3">
          <p className="text-sm font-medium">Contact</p>
          <div className="grid gap-1.5">
            <Label htmlFor="contactInfo" className="text-xs">WhatsApp number or Telegram id</Label>
            <Input
              id="contactInfo"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="+91..."
            />
            <p className="text-xs text-muted-foreground">
              Used only if there is an issue processing your withdrawal.
            </p>
          </div>
        </div>

        {message ? <p className="text-sm text-primary">{message}</p> : null}
        {error   ? <p className="text-sm text-destructive">{error}</p>   : null}

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Saving" : "Save profile"}
        </Button>
      </form>

      {/* Sign out */}
      <button
        className="text-xs text-muted-foreground underline text-center"
        onClick={async () => {
          await fetch("/api/auth/signout", { method: "POST" });
          window.location.assign("/login");
        }}
      >
        Sign out
      </button>
    </div>
  );
}
