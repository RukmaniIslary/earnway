import type { Metadata } from "next";
import { RatesTable } from "@/components/rates-table";

export const metadata: Metadata = { title: "Rates" };

export default function RatesPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Rates</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Estimates only. Your earnings are calculated from the ad revenue the
        service records each day, never from these numbers alone.
      </p>
      <RatesTable />
    </div>
  );
}
