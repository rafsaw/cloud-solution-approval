import { describe, expect, it, vi } from "vitest";

vi.mock("./env", () => ({ env: { LOG_LEVEL: "warn" } }));

describe("rootLogger", () => {
  it("is a pino logger at the configured level", async () => {
    const { rootLogger } = await import("./logger");

    expect(rootLogger.level).toBe("warn");
    expect(rootLogger.child({ requestId: "r-1" }).bindings()).toEqual({ requestId: "r-1" });
  });
});
