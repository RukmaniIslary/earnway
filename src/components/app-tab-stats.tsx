"use client";

import { BarChart3, TrendingUp, Eye } from "lucide-react";
import { formatCount, formatUsd } from "@/lib/money";
import type { LinkRow, AppSettings } from "@/components/app-shell";

type Props = {
  links: LinkRow[];
  settings: AppSettings;
};

export function AppTabStats({ links, settings }: Props) {
  const totalViews   = links.reduce((s, l) => s + l.viewsTotal, 0);
  const countedViews = links.reduce((s, l) => s + l.viewsValid, 0);

  // Estimated earnings: counted views / 1000 × CPM estimate
  const standardViews = links.filter((l) => l.plan === "STANDARD").reduce((s, l) => s + l.viewsValid, 0);
  const proViews      = links.filter((l) => l.plan === "PRO").reduce((s, l) => s + l.viewsValid, 0);
  const estEarnings   = (standardViews / 1000) * settings.cpmStandardEstimateUsd
                      + (proViews      / 1000) * settings.cpmProEstimateUsd;
  const avgCpm        = countedViews > 0
    ? (estEarnings / countedViews) * 1000
    : 0;

  return (
    <div className="p-4 grid gap-4">
      <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
        All-time statistics
      </p>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Eye className="size-4" />
            <span className="text-xs">Total views</span>
          </div>
          <p className="text-2xl font-semibold tabular-nums">{formatCount(totalViews)}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <TrendingUp className="size-4" />
            <span className="text-xs">Counted views</span>
          </div>
          <p className="text-2xl font-semibold tabular-nums">{formatCount(countedViews)}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <span className="text-xs font-medium">$</span>
            <span className="text-xs">Est. earnings</span>
          </div>
          <p className="text-2xl font-semibold tabular-nums">{formatUsd(estEarnings)}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Estimate only</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <BarChart3 className="size-4" />
            <span className="text-xs">Avg CPM</span>
          </div>
          <p className="text-2xl font-semibold tabular-nums">{formatUsd(avgCpm)}</p>
        </div>
      </div>

      {/* Per-link breakdown */}
      {links.length > 0 ? (
        <div className="rounded-xl border bg-card">
          <div className="border-b px-4 py-3">
            <p className="text-sm font-medium">Per link</p>
          </div>
          <div className="divide-y">
            {links.map((l) => (
              <div key={l.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <span className="font-mono text-sm text-primary">/{l.code}</span>
                  {l.title ? (
                    <p className="text-xs text-muted-foreground">{l.title}</p>
                  ) : null}
                </div>
                <div className="text-right">
                  <p className="text-sm tabular-nums font-medium">{formatCount(l.viewsValid)}</p>
                  <p className="text-xs text-muted-foreground">{formatCount(l.viewsTotal)} total</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">Create links to see statistics here.</p>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Estimated earnings shown here are based on CPM estimates. Actual earnings depend on
        recorded ad revenue entered by the admin.
      </p>
    </div>
  );
}
