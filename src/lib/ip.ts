import { createHmac } from "node:crypto";

/**
 * IP addresses are never stored raw. Every persisted reference to a client
 * is an HMAC-SHA256 digest keyed with IP_HASH_SECRET, so counts and limits
 * survive without keeping personal network identifiers on disk.
 */

export function hashWithSecret(value: string, secret: string): string {
  return createHmac("sha256", secret).update(value).digest("hex");
}

export function hashIp(ip: string, secret: string): string {
  return hashWithSecret(normalizeIp(ip), secret);
}

export function hashUserAgent(userAgent: string, secret: string): string {
  return hashWithSecret(userAgent, secret);
}

export function normalizeIp(ip: string): string {
  const trimmed = ip.trim();
  // Proxy headers sometimes append the client port to an IPv4 address.
  const withPort = /^(\d{1,3}(?:\.\d{1,3}){3}):\d{1,5}$/.exec(trimmed);
  if (withPort) return withPort[1]!;
  return trimmed;
}

export function getClientIp(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0];
    if (first && first.trim().length > 0) return normalizeIp(first);
  }
  const realIp = headers.get("x-real-ip");
  if (realIp) return normalizeIp(realIp);
  const cfIp = headers.get("cf-connecting-ip");
  if (cfIp) return normalizeIp(cfIp);
  return null;
}
