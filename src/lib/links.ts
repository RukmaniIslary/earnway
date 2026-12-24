/**
 * Link helpers — shared between the API routes and the dashboard.
 */
import { customAlphabet } from "nanoid";

// URL-safe alphabet, no look-alike characters (0/O, 1/l/I)
const alphabet = "23456789abcdefghjkmnpqrstuvwxyz";
const nanoid = customAlphabet(alphabet, 7);

export function generateCode(): string {
  return nanoid();
}

/** Allowed characters for a custom alias: letters, digits, hyphens, underscores. */
const ALIAS_RE = /^[a-zA-Z0-9_-]{3,32}$/;

export function validateAlias(alias: string): string | null {
  if (!ALIAS_RE.test(alias)) {
    return "Alias must be 3–32 characters and contain only letters, numbers, hyphens or underscores.";
  }
  if (/^-|-$/.test(alias)) {
    return "Alias must not start or end with a hyphen.";
  }
  // Reserved paths that would conflict with app routes
  const reserved = new Set([
    "api","login","logout","dashboard","admin","how-it-works",
    "rates","faq","contact","terms","privacy","acceptable-use",
    "report","sitemap","robots",
  ]);
  if (reserved.has(alias.toLowerCase())) {
    return `"${alias}" is a reserved word and cannot be used as an alias.`;
  }
  return null;
}

export function normalizeDestination(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    // Parse as-is first so we respect an explicit scheme
    const hasScheme = /^[a-zA-Z][a-zA-Z0-9+\-.]*:\/\//.test(trimmed);
    const url = new URL(hasScheme ? trimmed : `https://${trimmed}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}
