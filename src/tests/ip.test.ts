import { describe, expect, it } from "vitest";
import {
  getClientIp,
  hashIp,
  hashUserAgent,
  normalizeIp,
} from "@/lib/ip";

const SECRET = "test-secret";

describe("ip hashing", () => {
  it("hashes the same address to the same digest and never stores the raw ip", () => {
    const a = hashIp("203.0.113.7", SECRET);
    const b = hashIp("203.0.113.7", SECRET);
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toContain("203.0.113.7");
  });

  it("produces different digests for different addresses and keys", () => {
    expect(hashIp("203.0.113.7", SECRET)).not.toBe(
      hashIp("203.0.113.8", SECRET),
    );
    expect(hashIp("203.0.113.7", SECRET)).not.toBe(
      hashIp("203.0.113.7", "other-secret"),
    );
    expect(hashUserAgent("Mozilla/5.0", SECRET)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("strips a client port appended to an IPv4 address but keeps IPv6 intact", () => {
    expect(normalizeIp("203.0.113.7:54321")).toBe("203.0.113.7");
    expect(normalizeIp("2001:db8::1")).toBe("2001:db8::1");
  });
});

describe("client ip extraction", () => {
  it("prefers the first x-forwarded-for entry and trims it", () => {
    const headers = new Headers({
      "x-forwarded-for": "198.51.100.9 , 203.0.113.7",
    });
    expect(getClientIp(headers)).toBe("198.51.100.9");
  });

  it("falls back to x-real-ip and then to cf-connecting-ip", () => {
    expect(getClientIp(new Headers({ "x-real-ip": "198.51.100.4" }))).toBe(
      "198.51.100.4",
    );
    expect(
      getClientIp(new Headers({ "cf-connecting-ip": "198.51.100.5" })),
    ).toBe("198.51.100.5");
    expect(getClientIp(new Headers())).toBeNull();
  });
});
