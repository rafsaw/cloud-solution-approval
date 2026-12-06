import { describe, expect, it, vi } from "vitest";

async function loadEnv() {
  vi.resetModules();
  return (await import("./env")).env;
}

describe("app env", () => {
  it("defaults LOG_LEVEL to info", async () => {
    vi.stubEnv("LOG_LEVEL", undefined);

    expect(await loadEnv()).toEqual({ LOG_LEVEL: "info" });
  });

  it("accepts a valid LOG_LEVEL", async () => {
    vi.stubEnv("LOG_LEVEL", "debug");

    expect((await loadEnv()).LOG_LEVEL).toBe("debug");
  });

  it("fails at import (server start) for an invalid LOG_LEVEL", async () => {
    vi.stubEnv("LOG_LEVEL", "loud");

    await expect(loadEnv()).rejects.toThrow(/Invalid application environment[\s\S]*LOG_LEVEL/);
  });
});
