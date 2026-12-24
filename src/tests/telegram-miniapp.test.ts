import { createHash, createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyMiniAppData } from "@/lib/telegram-miniapp";

const BOT_TOKEN = "test-bot-token-miniapp";

function makeInitData(
  overrides: Record<string, string> = {},
  mangle = false,
): string {
  const user = JSON.stringify({
    id: 12345,
    first_name: "Alice",
    username: "alice",
  });

  const authDate = String(Math.floor(Date.now() / 1000));

  const fields: Record<string, string> = {
    auth_date: authDate,
    user,
    ...overrides,
  };

  // Build check string
  const checkString = Object.keys(fields)
    .sort()
    .map((k) => `${k}=${fields[k]}`)
    .join("\n");

  // Key = HMAC-SHA256("WebAppData", botToken)
  const secretKey = createHmac("sha256", "WebAppData")
    .update(BOT_TOKEN)
    .digest();

  let hash = createHmac("sha256", secretKey)
    .update(checkString)
    .digest("hex");

  if (mangle) hash = hash.slice(0, -2) + "ff";

  const params = new URLSearchParams({ ...fields, hash });
  return params.toString();
}

describe("verifyMiniAppData", () => {
  it("accepts valid initData", () => {
    const result = verifyMiniAppData(makeInitData(), BOT_TOKEN);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.user.id).toBe(12345);
      expect(result.user.username).toBe("alice");
    }
  });

  it("rejects tampered hash", () => {
    const result = verifyMiniAppData(makeInitData({}, true), BOT_TOKEN);
    expect(result.ok).toBe(false);
  });

  it("rejects wrong bot token", () => {
    const result = verifyMiniAppData(makeInitData(), "wrong-token");
    expect(result.ok).toBe(false);
  });

  it("rejects expired initData", () => {
    const oldDate = String(Math.floor(Date.now() / 1000) - 700);
    const result  = verifyMiniAppData(makeInitData({ auth_date: oldDate }), BOT_TOKEN);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("expired");
  });

  it("rejects initData with no hash", () => {
    const params = new URLSearchParams({ auth_date: String(Date.now() / 1000), user: "{}" });
    const result = verifyMiniAppData(params.toString(), BOT_TOKEN);
    expect(result.ok).toBe(false);
  });
});
