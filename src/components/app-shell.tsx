"use client";

import { useState } from "react";
import { Link2, BarChart3, Wallet, User } from "lucide-react";
import { AppTabLinks } from "@/components/app-tab-links";
import { AppTabStats } from "@/components/app-tab-stats";
import { AppTabWithdraw } from "@/components/app-tab-withdraw";
import { AppTabProfile } from "@/components/app-tab-profile";

export type AppUser = {
  id: string;
  telegramId: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  photoUrl: string | null;
  role: string;
  balanceUsd: number;
  pendingUsd: number;
  lifetimeUsd: number;
  savedUpiId: string | null;
  trafficSource: string | null;
  platformLink: string | null;
  contactInfo: string | null;
};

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

export type WithdrawalRow = {
  id: string;
  amountUsd: number;
  amountInr: number;
  rateUsdInr: number;
  upiId: string;
  status: string;
  requestedAt: string;
};

export type LedgerRow = {
  id: string;
  type: string;
  amountUsd: number;
  note: string | null;
  createdAt: string;
};

export type AppSettings = {
  minWithdrawUsd: number;
  usdInrRate: number;
  countdownSeconds: number;
  cpmStandardEstimateUsd: number;
  cpmProEstimateUsd: number;
};

type Tab = "links" | "stats" | "withdraw" | "profile";

const tabs = [
  { id: "links"    as Tab, label: "Links",    Icon: Link2    },
  { id: "stats"    as Tab, label: "Stats",    Icon: BarChart3 },
  { id: "withdraw" as Tab, label: "Withdraw", Icon: Wallet   },
  { id: "profile"  as Tab, label: "Profile",  Icon: User     },
];

type Props = {
  user: AppUser;
  links: LinkRow[];
  withdrawals: WithdrawalRow[];
  ledger: LedgerRow[];
  settings: AppSettings;
  appUrl: string;
};

export function AppShell({ user, links, withdrawals, ledger, settings, appUrl }: Props) {
  const [tab, setTab] = useState<Tab>("links");
  const [currentLinks, setLinks] = useState(links);
  const [balance, setBalance] = useState(user.balanceUsd);

  const displayName = user.firstName
    ? user.firstName + (user.lastName ? ` ${user.lastName}` : "")
    : user.username ? `@${user.username}` : user.telegramId;

  return (
    <div className="flex flex-col h-[calc(100dvh-3.5rem)]">
      {/* Top bar */}
      <div className="flex items-center gap-3 border-b bg-card px-4 py-3 shrink-0">
        {user.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.photoUrl} alt="" className="size-9 rounded-full" referrerPolicy="no-referrer" />
        ) : (
          <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
            {displayName.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="flex-1 min-w-0">
          <p className="truncate font-semibold text-sm">{displayName}</p>
          <p className="text-xs text-muted-foreground">
            Balance: <span className="font-medium text-foreground">${balance.toFixed(2)}</span>
            {user.pendingUsd > 0 ? (
              <span className="ml-2 text-muted-foreground">(+${user.pendingUsd.toFixed(2)} pending)</span>
            ) : null}
          </p>
        </div>
        {user.role === "ADMIN" && (
          <button
            type="button"
            className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary"
            onClick={() => {
              const adminDomain = process.env["NEXT_PUBLIC_ADMIN_DOMAIN"] || "admin.earnway.site";
              window.location.assign(`https://${adminDomain}/admin`);
            }}
          >
            Admin
          </button>
        )}
      </div>

      {/* Tab content — scrollable */}
      <div className="flex-1 overflow-y-auto">
        {tab === "links"    && (
          <AppTabLinks
            links={currentLinks}
            appUrl={appUrl}
            settings={settings}
            onLinksChange={setLinks}
          />
        )}
        {tab === "stats"    && (
          <AppTabStats links={currentLinks} settings={settings} />
        )}
        {tab === "withdraw" && (
          <AppTabWithdraw
            balanceUsd={balance}
            pendingUsd={user.pendingUsd}
            withdrawals={withdrawals}
            ledger={ledger}
            settings={settings}
            onWithdraw={(amount) => setBalance((b) => Math.max(0, b - amount))}
          />
        )}
        {tab === "profile"  && (
          <AppTabProfile user={user} />
        )}
      </div>

      {/* Bottom tab bar */}
      <nav className="border-t bg-card shrink-0">
        <div className="grid grid-cols-4">
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={
                "flex flex-col items-center gap-1 py-3 text-xs font-medium transition-colors " +
                (tab === id
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              <Icon className={`size-5 ${tab === id ? "stroke-[2.5px]" : ""}`} />
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
