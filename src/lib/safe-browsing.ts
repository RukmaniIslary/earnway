/**
 * Google Safe Browsing Lookup API v4.
 * Returns true if the URL is flagged as unsafe.
 * Silently returns false if the API key is not set or the request fails,
 * so a misconfigured key never blocks link creation.
 */

const ENDPOINT =
  "https://safebrowsing.googleapis.com/v4/threatMatches:find";

const THREAT_TYPES = [
  "MALWARE",
  "SOCIAL_ENGINEERING",
  "UNWANTED_SOFTWARE",
  "POTENTIALLY_HARMFUL_APPLICATION",
];

export async function isUnsafeUrl(url: string): Promise<boolean> {
  const apiKey = process.env["SAFE_BROWSING_API_KEY"];
  if (!apiKey) return false;

  try {
    const response = await fetch(`${ENDPOINT}?key=${apiKey}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        client: { clientId: "earnway", clientVersion: "1.0" },
        threatInfo: {
          threatTypes: THREAT_TYPES,
          platformTypes: ["ANY_PLATFORM"],
          threatEntryTypes: ["URL"],
          threatEntries: [{ url }],
        },
      }),
    });

    if (!response.ok) return false;
    const data = (await response.json()) as { matches?: unknown[] };
    return Array.isArray(data.matches) && data.matches.length > 0;
  } catch {
    return false;
  }
}
