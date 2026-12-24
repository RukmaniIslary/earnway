import { Link2 } from "lucide-react";
import Link from "next/link";
import { appName, legalNav, publicNav, supportEmail } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <p className="flex items-center gap-2 font-semibold">
            <Link2 className="size-4 text-primary" />
            {appName}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Short links with transparent, verifiable counting and payouts tied to
            recorded ad revenue.
          </p>
        </div>
        <div>
          <p className="text-sm font-medium">Product</p>
          <ul className="mt-2 space-y-1">
            {publicNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-medium">Legal and contact</p>
          <ul className="mt-2 space-y-1">
            {legalNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <a
                href={`mailto:${supportEmail}`}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                {supportEmail}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="mx-auto w-full max-w-5xl px-4 pb-6">
        <p className="text-xs text-muted-foreground">
          Rate figures are estimates. Earnings are calculated from ad revenue the
          service actually records and remain subject to review.
        </p>
      </div>
    </footer>
  );
}
