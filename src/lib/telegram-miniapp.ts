/**
 * Telegram Mini App — server-side initData verification.
 *
 * When a site opens inside Telegram as a Mini App, Telegram passes
 * initData as a URL-encoded string in window.Telegram.WebApp.initData.
 * We send that string to the server and verify it with HMAC-SHA256.
 *
 * Key   = HMAC-SHA256("WebAppData", botToken)
 * Data  = key=value pairs sorted alphabetically, joined by "\n", excluding "hash"
 *
 * Docs: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export type MiniAppUser = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  language_code?: string;
};

export type MiniAppVerifyResult =
  | { ok: true; user: MiniAppUser }
  | { ok: false; reason: string };

/** Maximum age of initData before we reject it (10 minutes). */
const MAX_AGE_SECONDS = 600;

export function verifyMiniAppData(
  initData: string,
  botToken: string,
): MiniAppVerifyResult {
  if (!initData || !botToken) {
    return { ok: false, reason: "Missing initData or bot token" };
  }

  // Parse the URL-encoded string
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(initData);
  } catch {
    return { ok: false, reason: "Malformed initData" };
  }

  const hash = params.get("hash");
  if (!hash) return { ok: false, reason: "Missing hash" };

  // Build the check string — all params except hash, sorted, joined by \n
  const entries: string[] = [];
  for (const [key, value] of params.entries()) {
    if (key !== "hash") entries.push(`${key}=${value}`);
  }
  entries.sort();
  const checkString = entries.join("\n");

  // Key is HMAC-SHA256("WebAppData", botToken)
  const secretKey = createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();

  const expectedHash = createHmac("sha256", secretKey)
    .update(checkString)
    .digest("hex");

  // Constant-time comparison
  const hashBuf     = Buffer.from(hash, "hex");
  const expectedBuf = Buffer.from(expectedHash, "hex");

  if (
    hashBuf.length !== expectedBuf.length ||
    !timingSafeEqual(hashBuf, expectedBuf)
  ) {
    return { ok: false, reason: "Invalid hash" };
  }

  // Check auth_date freshness
  const authDate = parseInt(params.get("auth_date") ?? "0", 10);
  if (!authDate) return { ok: false, reason: "Missing auth_date" };

  const age = Math.floor(Date.now() / 1000) - authDate;
  if (age > MAX_AGE_SECONDS) {
    return { ok: false, reason: "initData expired" };
  }

  // Parse user object
  const userRaw = params.get("user");
  if (!userRaw) return { ok: false, reason: "Missing user field" };

  let user: MiniAppUser;
  try {
    user = JSON.parse(userRaw) as MiniAppUser;
  } catch {
    return { ok: false, reason: "Malformed user field" };
  }

  if (!user.id || !Number.isInteger(user.id)) {
    return { ok: false, reason: "Invalid user id" };
  }

  return { ok: true, user };
}
