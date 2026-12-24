import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { AdminNav } from "@/components/admin-nav";

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 md:flex-row">
      <aside className="w-full shrink-0 md:w-56">
        <AdminNav user={user} />
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
