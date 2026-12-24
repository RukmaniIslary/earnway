import "dotenv/config";
import { BigNumber } from "@prisma/orm-postgres/runtime";
import { db } from "./db";
import { hashIp } from "../src/lib/ip";

const money = (value: string | number) => new BigNumber(value);
const ipSecret = process.env["IP_HASH_SECRET"] ?? "seed-ip-secret";

const adminTelegramIds = (process.env["ADMIN_TELEGRAM_IDS"] ?? "8620648910")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

const demoTelegramId = "100000002";

function daysAgo(days: number, hourOffset = 0): Date {
  return new Date(Date.now() - days * 86_400_000 - hourOffset * 3_600_000);
}

function isoDay(days: number): string {
  return daysAgo(days).toISOString().slice(0, 10);
}

async function main() {
  // Admin accounts come from ADMIN_TELEGRAM_IDS so the first real login
  // already has the admin role.
  for (const telegramId of adminTelegramIds) {
    await db.orm.public.User.upsert({
      create: {
        telegramId,
        role: "ADMIN",
        firstName: "Admin",
      },
      update: { role: "ADMIN" },
      conflictOn: ["telegramId"],
    });
  }

  const demoUser = await db.orm.public.User.upsert({
    create: {
      telegramId: demoTelegramId,
      username: "demo_publisher",
      firstName: "Demo",
      role: "USER",
    },
    update: {},
    conflictOn: ["telegramId"],
  });

  const admin = await db.orm.public.User.first({ telegramId: adminTelegramIds[0] ?? "100000001" });

  // Single settings row. Values here are estimates and admin-editable.
  await db.orm.public.Settings.upsert({
    create: {
      id: 1,
      cpmStandardEstimateUsd: money("1.2"),
      cpmProEstimateUsd: money("2.4"),
      revenueShareStandard: money("0.7"),
      revenueSharePro: money("0.75"),
      usdInrRate: money("83"),
      minWithdrawUsd: money("5"),
      holdDays: 3,
      perVisitorDailyViews: 5,
      perIpDailyViews: 15,
      userDailyViewLimit: 200,
      countdownSeconds: 8,
    },
    update: {},
    conflictOn: ["id"],
  });

  const standardLink = await db.orm.public.Link.upsert({
    create: {
      ownerId: demoUser.id,
      code: "demo",
      destination: "https://example.com/standard-destination",
      title: "Demo standard link",
      plan: "STANDARD",
    },
    update: {},
    conflictOn: ["code"],
  });

  const proLink = await db.orm.public.Link.upsert({
    create: {
      ownerId: demoUser.id,
      code: "pro-demo",
      destination: "https://example.com/pro-destination",
      title: "Demo pro link",
      plan: "PRO",
    },
    update: {},
    conflictOn: ["code"],
  });

  // Yesterday's recorded Monetag revenue, ready for the earnings stage to
  // distribute across counted views.
  await db.orm.public.AdRevenue.upsert({
    create: {
      day: isoDay(1),
      revenueUsd: money("10"),
      enteredBy: admin?.id ?? null,
    },
    update: {},
    conflictOn: ["day"],
  });

  const hasHistory =
    (await db.orm.public.LedgerEntry.select("id").limit(1).all()).length > 0;

  if (!hasHistory) {
    const day = daysAgo(1);

    const viewRows = [
      {
        linkId: standardLink.id,
        visitorId: "seed-visitor-a",
        ipHash: hashIp("198.51.100.10", ipSecret),
        outcome: "COUNTED" as const,
        counted: true,
        createdAt: day,
      },
      {
        linkId: standardLink.id,
        visitorId: "seed-visitor-b",
        ipHash: hashIp("198.51.100.11", ipSecret),
        outcome: "COUNTED" as const,
        counted: true,
        createdAt: day,
      },
      {
        linkId: standardLink.id,
        visitorId: "seed-visitor-c",
        ipHash: hashIp("198.51.100.12", ipSecret),
        outcome: "COUNTED" as const,
        counted: true,
        createdAt: day,
      },
      {
        linkId: standardLink.id,
        visitorId: "seed-visitor-d",
        ipHash: hashIp("198.51.100.13", ipSecret),
        outcome: "REPEAT_VIEW" as const,
        counted: false,
        reason: "Same visitor already counted within the window",
        createdAt: day,
      },
      {
        linkId: proLink.id,
        visitorId: "seed-visitor-e",
        ipHash: hashIp("198.51.100.14", ipSecret),
        outcome: "COUNTED" as const,
        counted: true,
        createdAt: day,
      },
      {
        linkId: proLink.id,
        visitorId: "seed-visitor-f",
        ipHash: hashIp("198.51.100.15", ipSecret),
        outcome: "COUNTED" as const,
        counted: true,
        createdAt: day,
      },
    ];

    for (const row of viewRows) {
      await db.orm.public.View.create(row);
    }

    const withdrawal = await db.orm.public.Withdrawal.create({
      userId: demoUser.id,
      amountUsd: money("6"),
      amountInr: money("498"),
      rateUsdInr: money("83"),
      upiId: "demo@upi",
      status: "PENDING",
      requestedAt: day,
    });

    const opening = day;
    await db.orm.public.LedgerEntry.createAll([
      {
        userId: demoUser.id,
        type: "EARNING_HELD",
        amountUsd: money("0.8"),
        balanceAfterUsd: money("0"),
        pendingAfterUsd: money("0.8"),
        refType: "ad_revenue",
        refId: isoDay(2),
        note: "Counted views, pending review",
        createdAt: daysAgo(2),
      },
      {
        userId: demoUser.id,
        type: "EARNING_HELD",
        amountUsd: money("1.2"),
        balanceAfterUsd: money("0"),
        pendingAfterUsd: money("2"),
        refType: "ad_revenue",
        refId: isoDay(1),
        note: "Counted views, pending review",
        createdAt: opening,
      },
      {
        userId: demoUser.id,
        type: "EARNING_HELD",
        amountUsd: money("1.2"),
        balanceAfterUsd: money("0"),
        pendingAfterUsd: money("3.2"),
        refType: "ad_revenue",
        refId: isoDay(1),
        note: "Counted views, pending review",
        createdAt: opening,
      },
      {
        userId: demoUser.id,
        type: "ADMIN_ADJUSTMENT",
        amountUsd: money("12.5"),
        balanceAfterUsd: money("12.5"),
        pendingAfterUsd: money("3.2"),
        note: "Seed opening balance",
        createdAt: daysAgo(2),
      },
      {
        userId: demoUser.id,
        type: "WITHDRAWAL_REQUESTED",
        amountUsd: money("-6"),
        balanceAfterUsd: money("6.5"),
        pendingAfterUsd: money("3.2"),
        refType: "withdrawal",
        refId: withdrawal.id,
        note: "UPI withdrawal requested",
        createdAt: opening,
      },
    ]);
  }

  await db.orm.public.User.where({ id: demoUser.id }).updateFirst({
    balanceUsd: money("6.5"),
    pendingUsd: money("3.2"),
    lifetimeUsd: money("15.7"),
  });

  await db.orm.public.Link.where({ id: standardLink.id }).updateFirst({
    viewsTotal: 4,
    viewsValid: 3,
  });
  await db.orm.public.Link.where({ id: proLink.id }).updateFirst({
    viewsTotal: 2,
    viewsValid: 2,
  });

  console.log("Seed complete.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    const maybeClose = (db as unknown as { close?: () => Promise<void> }).close;
    if (maybeClose) await maybeClose.call(db);
  });
