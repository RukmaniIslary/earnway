"use client";

import { useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";

const categories = [
  { value: "PHISHING", label: "Phishing or scam" },
  { value: "MALWARE", label: "Malware or unwanted download" },
  { value: "ADULT_CONTENT", label: "Adult content" },
  { value: "SPAM", label: "Spam or misleading page" },
  { value: "COPYRIGHT", label: "Copyright issue" },
  { value: "OTHER", label: "Other" },
] as const;

export function ReportForm() {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("sending");
    setMessage("");

    const form = new FormData(event.currentTarget);
    const payload = {
      shortLink: String(form.get("shortLink") ?? ""),
      destination: String(form.get("destination") ?? ""),
      category: String(form.get("category") ?? ""),
      details: String(form.get("details") ?? ""),
      contact: String(form.get("contact") ?? ""),
    };

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { ok: boolean; message: string };
      if (!response.ok || !data.ok) throw new Error(data.message);
      setState("done");
      setMessage("Report received. The admin team will review the link.");
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error && error.message
          ? error.message
          : "The report could not be sent. Try again shortly.",
      );
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Report a link</CardTitle>
        <CardDescription>
          Paste the short link you want reviewed. An account is not required.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {state === "done" ? (
          <p className="rounded-md border bg-muted/40 p-4 text-sm">
            {message}
          </p>
        ) : (
          <form className="grid gap-4" onSubmit={onSubmit}>
            <div className="grid gap-2">
              <Label htmlFor="shortLink">Short link or code</Label>
              <Input
                id="shortLink"
                name="shortLink"
                required
                placeholder="https://example.com/abc123 or abc123"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="category">Reason</Label>
              <Select name="category" required defaultValue="PHISHING">
                <SelectTrigger id="category">
                  <SelectValue placeholder="Choose a reason" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="destination">Destination URL, if known</Label>
              <Input
                id="destination"
                name="destination"
                placeholder="https://destination.example/page"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="details">What happened</Label>
              <Textarea
                id="details"
                name="details"
                required
                minLength={20}
                maxLength={2000}
                placeholder="Describe the problem in at least twenty characters."
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="contact">Your contact, optional</Label>
              <Input
                id="contact"
                name="contact"
                type="email"
                placeholder="you@example.com"
              />
            </div>

            {state === "error" ? (
              <p className="text-sm text-destructive">{message}</p>
            ) : null}

            <Button type="submit" disabled={state === "sending"}>
              {state === "sending" ? "Sending report" : "Send report"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
