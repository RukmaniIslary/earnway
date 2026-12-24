import type { Metadata } from "next";
import { ReportForm } from "@/components/report-form";

export const metadata: Metadata = { title: "Report a link" };

export default function ReportPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Report a link</h1>
      <p className="mt-2 text-muted-foreground">
        Reports go straight to the admin review queue. Links that violate the
        acceptable use policy are disabled and their earnings voided.
      </p>
      <div className="mt-8">
        <ReportForm />
      </div>
    </div>
  );
}
