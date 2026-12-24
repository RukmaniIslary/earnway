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

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPlaceholderPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16">
      <Card>
        <CardHeader>
          <CardTitle>Dashboard</CardTitle>
          <CardDescription>
            The link builder, statistics and wallet arrive with the login and
            links stages of the build.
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
