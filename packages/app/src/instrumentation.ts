import type { Instrumentation } from "next";

// `process.env.NEXT_RUNTIME` is replaced at build time by Next.js, so it must be read literally here.
/* eslint-disable no-restricted-properties */

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Fail at server start, not on the first request, when the environment is invalid.
    await import("./server/env");
  }
}

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { rootLogger } = await import("./server/logger");
  const digest =
    typeof error === "object" && error !== null && "digest" in error ? String(error.digest) : undefined;
  rootLogger.error(
    {
      err: error,
      digest,
      method: request.method,
      path: request.path,
      routePath: context.routePath,
      routeType: context.routeType,
    },
    "Unhandled request error",
  );
};
