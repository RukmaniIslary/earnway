import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Admin panel</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Signed in as{" "}
          {user.firstName ?? user.username ?? user.telegramId}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {[
          {
            title: "Users",
            description: "Browse, ban and promote users. Arrives in Stage 6.",
          },
          {
            title: "Links",
            description: "Review and disable links. Arrives in Stage 6.",
          },
          {
            title: "Withdrawals",
            description: "Approve, reject and mark withdrawals paid. Arrives in Stage 5.",
          },
          {
            title: "Revenue entry",
            description: "Enter daily Monetag revenue. Arrives in Stage 5.",
          },
          {
            title: "Rates and limits",
            description: "Edit CPM estimates, revenue shares and daily limits. Arrives in Stage 6.",
          },
          {
            title: "Abuse reports",
            description: "Review and resolve reports. Arrives in Stage 6.",
          },
        ].map((item) => (
          <Card key={item.title}>
            <CardHeader>
              <CardTitle className="text-base">{item.title}</CardTitle>
              <CardDescription>{item.description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
