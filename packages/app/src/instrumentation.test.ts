import { beforeEach, describe, expect, it, vi } from "vitest";

const rootLogger = { error: vi.fn() };
vi.mock("./server/logger", () => ({ rootLogger }));
const envModule = vi.hoisted(() => vi.fn(() => ({ env: { LOG_LEVEL: "info" } })));
vi.mock("./server/env", envModule);

const { onRequestError, register } = await import("./instrumentation");

const request = { path: "/admin", method: "GET", headers: {} };
const context = {
  routerKind: "App Router",
  routePath: "/admin",
  routeType: "render",
  renderSource: "react-server-components",
  revalidateReason: undefined,
} as const;

beforeEach(() => {
  rootLogger.error.mockReset();
});

describe("register", () => {
  it("validates the environment at server start in the Node.js runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");

    await register();

    expect(envModule).toHaveBeenCalledOnce();
  });

  it("does nothing in the edge runtime", async () => {
    envModule.mockClear();
    vi.stubEnv("NEXT_RUNTIME", "edge");

    await register();

    expect(envModule).not.toHaveBeenCalled();
  });
});

describe("onRequestError", () => {
  it("logs an unhandled error once, with its digest and route", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    const error = Object.assign(new Error("boom"), { digest: "12345" });

    await onRequestError(error, request, context);

    expect(rootLogger.error).toHaveBeenCalledWith(
      { err: error, digest: "12345", method: "GET", path: "/admin", routePath: "/admin", routeType: "render" },
      "Unhandled request error",
    );
  });

  it.each([new Error("no digest"), "a string", null])("logs %o without a digest", async (error) => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");

    await onRequestError(error, request, context);

    expect(rootLogger.error).toHaveBeenCalledWith(expect.objectContaining({ digest: undefined }), expect.any(String));
  });

  it("does nothing in the edge runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");

    await onRequestError(new Error("boom"), request, context);

    expect(rootLogger.error).not.toHaveBeenCalled();
  });
});
