"use client";

import { BarChart3, Link2, LogOut, Settings, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

type User = {
  firstName: string | null;
  username: string | null;
  telegramId: string;
  photoUrl: string | null;
  role: string;
};

const navItems = [
  { href: "/dashboard", label: "Overview", icon: BarChart3, exact: true },
  { href: "/dashboard/links", label: "Links", icon: Link2, exact: false },
  { href: "/dashboard/wallet", label: "Wallet", icon: Wallet, exact: false },
] as const;

export function DashboardNav({ user }: { user: User }) {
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
      <div className="mb-2 flex items-center gap-2 px-2 py-1">
        {user.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.photoUrl}
            alt=""
            className="size-7 rounded-full"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
            {displayName.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="truncate text-sm font-medium">{displayName}</span>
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

      {user.role === "ADMIN" && (
        <Link
          href="/admin"
          className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Settings className="size-4 shrink-0" />
          Admin panel
        </Link>
      )}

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
