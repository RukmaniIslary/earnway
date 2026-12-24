import { describe, expect, it } from "vitest";
import {
  generateCode,
  normalizeDestination,
  validateAlias,
} from "@/lib/links";

describe("generateCode", () => {
  it("produces a 7-character string from the safe alphabet", () => {
    for (let i = 0; i < 20; i++) {
      const code = generateCode();
      expect(code).toMatch(/^[23456789abcdefghjkmnpqrstuvwxyz]{7}$/);
    }
  });

  it("produces unique codes on repeated calls", () => {
    const codes = new Set(Array.from({ length: 100 }, () => generateCode()));
    expect(codes.size).toBe(100);
  });
});

describe("validateAlias", () => {
  it("accepts valid aliases", () => {
    expect(validateAlias("hello")).toBeNull();
    expect(validateAlias("my-link")).toBeNull();
    expect(validateAlias("abc123")).toBeNull();
    expect(validateAlias("a_b_c")).toBeNull();
  });

  it("rejects aliases that are too short or too long", () => {
    expect(validateAlias("ab")).not.toBeNull();
    expect(validateAlias("a".repeat(33))).not.toBeNull();
  });

  it("rejects aliases with invalid characters", () => {
    expect(validateAlias("hello world")).not.toBeNull();
    expect(validateAlias("hello!")).not.toBeNull();
    expect(validateAlias("hello/page")).not.toBeNull();
  });

  it("rejects aliases starting or ending with a hyphen", () => {
    expect(validateAlias("-hello")).not.toBeNull();
    expect(validateAlias("hello-")).not.toBeNull();
  });

  it("rejects reserved route names", () => {
    expect(validateAlias("login")).not.toBeNull();
    expect(validateAlias("admin")).not.toBeNull();
    expect(validateAlias("api")).not.toBeNull();
    expect(validateAlias("DASHBOARD")).not.toBeNull();
  });
});

describe("normalizeDestination", () => {
  it("accepts valid http and https urls", () => {
    expect(normalizeDestination("https://example.com")).toBe("https://example.com/");
    expect(normalizeDestination("http://example.com/page")).toBe("http://example.com/page");
  });

  it("prepends https when the scheme is missing", () => {
    expect(normalizeDestination("example.com")).toBe("https://example.com/");
  });

  it("rejects non-http protocols", () => {
    expect(normalizeDestination("javascript:alert(1)")).toBeNull();
    expect(normalizeDestination("ftp://files.example.com")).toBeNull();
  });

  it("returns null for empty or junk input", () => {
    expect(normalizeDestination("")).toBeNull();
    expect(normalizeDestination("not a url at all!!!")).toBeNull();
  });
});
