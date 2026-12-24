"use client";

import {
  AlertCircle,
  BarChart3,
  Link2,
  LogOut,
  Settings,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

type User = {
  firstName: string | null;
  username: string | null;
  telegramId: string;
};

const navItems = [
  { href: "/admin", label: "Overview", icon: BarChart3, exact: true },
  { href: "/admin/users", label: "Users", icon: Users, exact: false },
  { href: "/admin/links", label: "Links", icon: Link2, exact: false },
  { href: "/admin/withdrawals", label: "Withdrawals", icon: Wallet, exact: false },
  { href: "/admin/revenue", label: "Revenue entry", icon: BarChart3, exact: false },
  { href: "/admin/reports", label: "Reports", icon: AlertCircle, exact: false },
  { href: "/admin/settings", label: "Settings", icon: Settings, exact: false },
] as const;

export function AdminNav({ user }: { user: User }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const displayName =
    user.firstName ?? (user.username ? `@${user.username}` : user.telegramId);

  return (
    <nav className="flex flex-col gap-1">
      <div className="mb-2 px-2 py-1">
        <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
          Admin
        </p>
        <p className="mt-0.5 truncate text-sm font-medium">{displayName}</p>
      </div>

      <Separator className="my-1" />

      {navItems.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors",
              active
                ? "bg-accent font-medium text-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            <item.icon className="size-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}

      <Link
        href="/dashboard"
        className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
      >
        <BarChart3 className="size-4 shrink-0" />
        Dashboard
      </Link>

      <Separator className="my-1" />

      <Button
        variant="ghost"
        size="sm"
        className="justify-start gap-2 px-2 text-muted-foreground"
        onClick={signOut}
      >
        <LogOut className="size-4 shrink-0" />
        Sign out
      </Button>
    </nav>
  );
}
