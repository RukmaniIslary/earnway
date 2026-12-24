import { createHash, createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyTelegramPayload } from "@/lib/telegram-auth";

const BOT_TOKEN = "test-bot-token-1234567890";

function makePayload(
  overrides: Partial<Record<string, string>> = {},
  mangle = false,
): Record<string, string> {
  const authDate = String(Math.floor(Date.now() / 1000));
  const data: Record<string, string> = {
    id: "12345",
    first_name: "Alice",
    username: "alice",
    auth_date: authDate,
    ...overrides,
  };

  const checkString = Object.keys(data)
    .sort()
    .map((k) => `${k}=${data[k]}`)
    .join("\n");

  const secretKey = createHash("sha256").update(BOT_TOKEN).digest();
  let hash = createHmac("sha256", secretKey).update(checkString).digest("hex");

  if (mangle) hash = hash.slice(0, -2) + "ff";

  return { ...data, hash };
}

describe("verifyTelegramPayload", () => {
  it("accepts a valid payload", () => {
    const result = verifyTelegramPayload(makePayload(), BOT_TOKEN);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.user.id).toBe(12345);
      expect(result.user.username).toBe("alice");
    }
  });

  it("rejects a tampered hash", () => {
    const result = verifyTelegramPayload(makePayload({}, true), BOT_TOKEN);
    expect(result.ok).toBe(false);
  });

  it("rejects a payload verified with the wrong token", () => {
    const result = verifyTelegramPayload(makePayload(), "wrong-token");
    expect(result.ok).toBe(false);
  });

  it("rejects an expired payload", () => {
    const oldDate = String(Math.floor(Date.now() / 1000) - 400);
    const result = verifyTelegramPayload(makePayload({ auth_date: oldDate }), BOT_TOKEN);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("expired");
  });

  it("rejects a payload with no hash field", () => {
    const { hash: _h, ...noHash } = makePayload();
    const result = verifyTelegramPayload(noHash, BOT_TOKEN);
    expect(result.ok).toBe(false);
  });
});
