import { describe, expect, it } from "vitest";
import { isBot } from "@/lib/bot-detection";

describe("isBot", () => {
  it("flags common crawler user agents", () => {
    expect(isBot("Googlebot/2.1 (+http://www.google.com/bot.html)")).toBe(true);
    expect(isBot("Mozilla/5.0 (compatible; bingbot/2.0)")).toBe(true);
    expect(isBot("TelegramBot (like TwitterBot)")).toBe(true);
    expect(isBot("python-requests/2.28")).toBe(true);
    expect(isBot("curl/7.88")).toBe(true);
    expect(isBot("HeadlessChrome/114")).toBe(true);
  });

  it("does not flag normal browser user agents", () => {
    expect(
      isBot(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
      ),
    ).toBe(false);
    expect(
      isBot(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605 Mobile/15E148",
      ),
    ).toBe(false);
  });

  it("flags empty and null user agents as bots", () => {
    expect(isBot("")).toBe(true);
    expect(isBot(null)).toBe(true);
  });
});
