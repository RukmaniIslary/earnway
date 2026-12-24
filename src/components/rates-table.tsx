"use client";

import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatUsd } from "@/lib/money";
import { defaultRates } from "@/lib/site";

type Rates = {
  standardCpmEstimateUsd: number;
  proCpmEstimateUsd: number;
  standardRevenueShare: number;
  proRevenueShare: number;
  minWithdrawUsd: number;
  usdInrRate: number;
  holdDays: number;
};

export function RatesTable() {
  const [rates, setRates] = useState<Rates>({ ...defaultRates });

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/settings")
      .then((response) => response.json() as Promise<{ rates: Rates }>)
      .then((data) => {
        if (!cancelled && data?.rates) setRates(data.rates);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <Table className="mt-8">
        <TableHeader>
          <TableRow>
            <TableHead>Plan</TableHead>
            <TableHead>Ad pages</TableHead>
            <TableHead>Estimated per 1,000 counted views</TableHead>
            <TableHead>Publisher share of recorded revenue</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">Standard</TableCell>
            <TableCell>1</TableCell>
            <TableCell>{formatUsd(rates.standardCpmEstimateUsd)}</TableCell>
            <TableCell>
              {Math.round(rates.standardRevenueShare * 100)}%
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Pro</TableCell>
            <TableCell>2</TableCell>
            <TableCell>{formatUsd(rates.proCpmEstimateUsd)}</TableCell>
            <TableCell>{Math.round(rates.proRevenueShare * 100)}%</TableCell>
          </TableRow>
        </TableBody>
      </Table>

      <dl className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border p-4">
          <dt className="text-sm text-muted-foreground">Minimum withdrawal</dt>
          <dd className="mt-1 text-xl font-semibold">
            {formatUsd(rates.minWithdrawUsd)}
          </dd>
        </div>
        <div className="rounded-lg border p-4">
          <dt className="text-sm text-muted-foreground">Payout method</dt>
          <dd className="mt-1 text-xl font-semibold">UPI</dd>
        </div>
        <div className="rounded-lg border p-4">
          <dt className="text-sm text-muted-foreground">Review hold</dt>
          <dd className="mt-1 text-xl font-semibold">{rates.holdDays} days</dd>
        </div>
      </dl>

      <p className="mt-6 text-sm text-muted-foreground">
        The USD to INR rate used for payouts is set by the admin and shown in
        the wallet before you request a withdrawal. Counted views from proxy,
        VPN, bot or repeat traffic are excluded from every figure above.
      </p>
    </>
  );
}
