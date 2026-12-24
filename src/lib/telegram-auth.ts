/**
 * Telegram Login Widget — server-side verification.
 *
 * The widget POSTs a data object signed with HMAC-SHA256.
 * Key  = SHA256(bot_token)
 * Data = sorted key=value pairs joined by "\n", excluding "hash"
 *
 * Docs: https://core.telegram.org/widgets/login#checking-authorization
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export type TelegramUser = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
};

export type VerifyResult =
  | { ok: true; user: TelegramUser }
  | { ok: false; reason: string };

/** Maximum age of a Telegram auth payload before we reject it (5 minutes). */
const MAX_AGE_SECONDS = 300;

export function verifyTelegramPayload(
  data: Record<string, string>,
  botToken: string,
): VerifyResult {
  const { hash, ...rest } = data;

  if (!hash) return { ok: false, reason: "Missing hash" };

  // Build the check string: alphabetically sorted key=value pairs joined by \n
  const checkString = Object.keys(rest)
    .sort()
    .map((k) => `${k}=${rest[k]}`)
    .join("\n");

  // Secret key is SHA-256 of the bot token (not the token itself)
  const secretKey = createHash("sha256").update(botToken).digest();
  const expectedHash = createHmac("sha256", secretKey)
    .update(checkString)
    .digest("hex");

  // Constant-time comparison to prevent timing attacks
  const hashBuf = Buffer.from(hash, "hex");
  const expectedBuf = Buffer.from(expectedHash, "hex");

  if (
    hashBuf.length !== expectedBuf.length ||
    !timingSafeEqual(hashBuf, expectedBuf)
  ) {
    return { ok: false, reason: "Invalid hash" };
  }

  const authDate = Number(rest["auth_date"]);
  if (!Number.isFinite(authDate)) {
    return { ok: false, reason: "Missing auth_date" };
  }

  const ageSeconds = Math.floor(Date.now() / 1000) - authDate;
  if (ageSeconds > MAX_AGE_SECONDS) {
    return { ok: false, reason: "Payload expired" };
  }

  const id = Number(rest["id"]);
  if (!Number.isInteger(id) || id <= 0) {
    return { ok: false, reason: "Invalid id" };
  }

  return {
    ok: true,
    user: {
      id,
      first_name: rest["first_name"] ?? "",
      last_name: rest["last_name"],
      username: rest["username"],
      photo_url: rest["photo_url"],
      auth_date: authDate,
      hash,
    },
  };
}
