import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Admin" };

export default function AdminPlaceholderPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16">
      <Card>
        <CardHeader>
          <CardTitle>Admin panel</CardTitle>
          <CardDescription>
            User, link, rate, withdrawal and abuse-report management arrives
            with the admin stage of the build.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" render={<Link href="/" />}>
            Back to the home page
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
